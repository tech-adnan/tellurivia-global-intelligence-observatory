import { createHash } from "node:crypto";
import { mkdir, readFile, writeFile, stat } from "node:fs/promises";
import path from "node:path";

export const ROOT = path.resolve(import.meta.dirname, "../..");
export const RAW_DIR = path.join(ROOT, "data/raw");
export const MANIFEST_DIR = path.join(ROOT, "data/manifests");
export const PUBLIC_DATA = path.join(ROOT, "public/data");
export const YEAR_MIN = 2000;

export const sha256 = (buf: Buffer | string) => createHash("sha256").update(buf).digest("hex");

export async function ensureDir(dir: string) {
  await mkdir(dir, { recursive: true });
}

export async function exists(p: string) {
  try {
    await stat(p);
    return true;
  } catch {
    return false;
  }
}

export async function readJson<T>(p: string): Promise<T> {
  return JSON.parse(await readFile(p, "utf8")) as T;
}

export async function writeJson(p: string, data: unknown, pretty = false) {
  await ensureDir(path.dirname(p));
  const body = JSON.stringify(data, null, pretty ? 2 : undefined) + "\n";
  await writeFile(p, body);
  return sha256(body);
}

export class FetchBlockedError extends Error {}

/** fetch with timeout, bounded retries and exponential backoff; honours Retry-After on 429. */
export async function fetchWithRetry(url: string, opts: { timeoutMs?: number; retries?: number; headers?: Record<string, string> } = {}) {
  const { timeoutMs = 60_000, retries = 3, headers } = opts;
  let lastErr: unknown;
  for (let attempt = 0; attempt <= retries; attempt++) {
    const ctrl = new AbortController();
    const t = setTimeout(() => ctrl.abort(), timeoutMs);
    try {
      const res = await fetch(url, { signal: ctrl.signal, headers: { "user-agent": "tellurivia-data-pipeline/1.0", ...headers } });
      clearTimeout(t);
      if (res.status === 403 && res.headers.get("x-agent-proxy") !== null) throw new FetchBlockedError(`Host blocked by network policy: ${url}`);
      if (res.status === 429 || res.status >= 500) {
        const ra = Number(res.headers.get("retry-after"));
        await sleep((Number.isFinite(ra) && ra > 0 ? ra * 1000 : 1000 * 2 ** attempt) + Math.random() * 250);
        lastErr = new Error(`HTTP ${res.status} for ${url}`);
        continue;
      }
      if (!res.ok) throw new Error(`HTTP ${res.status} for ${url}`);
      return Buffer.from(await res.arrayBuffer());
    } catch (err) {
      clearTimeout(t);
      lastErr = err;
      if (err instanceof FetchBlockedError) throw err;
      const msg = String((err as Error)?.cause ?? err);
      // Proxy CONNECT refusal surfaces as a tunnel/connect error: treat as blocked, do not hammer.
      if (/403|tunnel|ECONNREFUSED|not in allowlist|connect_rejected/i.test(msg)) throw new FetchBlockedError(`Host unreachable from this environment: ${url} (${msg})`);
      await sleep(1000 * 2 ** attempt);
    }
  }
  throw lastErr instanceof Error ? lastErr : new Error(String(lastErr));
}

export const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

/** Run async tasks with bounded concurrency. */
export async function pool<T, R>(items: T[], limit: number, fn: (item: T) => Promise<R>): Promise<R[]> {
  const out: R[] = new Array(items.length);
  let i = 0;
  const workers = Array.from({ length: Math.min(limit, items.length) }, async () => {
    while (i < items.length) {
      const idx = i++;
      out[idx] = await fn(items[idx]);
    }
  });
  await Promise.all(workers);
  return out;
}

/** RFC 4180 CSV parser (quoted fields, escaped quotes, CRLF). */
export function parseCsv(text: string): Record<string, string>[] {
  const rows: string[][] = [];
  let row: string[] = [];
  let field = "";
  let inQuotes = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (inQuotes) {
      if (c === '"') {
        if (text[i + 1] === '"') {
          field += '"';
          i++;
        } else inQuotes = false;
      } else field += c;
    } else if (c === '"') inQuotes = true;
    else if (c === ",") {
      row.push(field);
      field = "";
    } else if (c === "\n" || c === "\r") {
      if (c === "\r" && text[i + 1] === "\n") i++;
      row.push(field);
      rows.push(row);
      row = [];
      field = "";
    } else field += c;
  }
  if (field.length || row.length) {
    row.push(field);
    rows.push(row);
  }
  const [header, ...body] = rows.filter((r) => r.length > 1 || r[0] !== "");
  return body.map((r) => Object.fromEntries(header.map((h, j) => [h, r[j] ?? ""])));
}

export interface SnapshotRecord {
  sourceId: string;
  status: "ingested" | "blocked" | "failed" | "not-attempted";
  retrievedAt: string | null;
  dir: string | null;
  files: { name: string; url: string; bytes: number; sha256: string }[];
  detail: string;
}

export const SNAPSHOT_MANIFEST = path.join(MANIFEST_DIR, "snapshots.json");
