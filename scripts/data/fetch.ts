/**
 * `pnpm data:fetch` — acquire raw, immutable source snapshots into data/raw/<source>/<date>/.
 * Records checksums and acquisition status in data/manifests/snapshots.json.
 * A failed or blocked acquisition never overwrites the last-known-good snapshot record.
 */
import { readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { INDICATORS } from "../../src/lib/data/indicator-registry";
import { SOURCES } from "./sources";
import {
  ensureDir,
  exists,
  fetchWithRetry,
  FetchBlockedError,
  RAW_DIR,
  readJson,
  sha256,
  sleep,
  SNAPSHOT_MANIFEST,
  type SnapshotRecord,
  writeJson,
  YEAR_MIN,
} from "./lib";
import { COMTRADE_REPORTERS } from "./comtrade-scope";

const today = new Date().toISOString().slice(0, 10);
const only = process.argv.slice(2);

async function loadManifest(): Promise<Record<string, SnapshotRecord>> {
  return (await exists(SNAPSHOT_MANIFEST)) ? readJson(SNAPSHOT_MANIFEST) : {};
}

/** Single fast request; any failure is reported as an unreachable host so the job stops early. */
async function probe(url: string, headers?: Record<string, string>) {
  try {
    await fetchWithRetry(url, { retries: 0, timeoutMs: 20_000, headers });
  } catch (err) {
    throw new FetchBlockedError(`Host unreachable from this environment (network policy or outage): ${new URL(url).host} — ${(err as Error).message}`);
  }
}

async function fetchFiles(sourceId: string): Promise<SnapshotRecord> {
  const src = SOURCES.find((s) => s.id === sourceId)!;
  const dir = path.join(RAW_DIR, sourceId, today);
  await ensureDir(dir);
  const files: SnapshotRecord["files"] = [];
  for (const f of src.files ?? []) {
    const buf = await fetchWithRetry(f.url, { timeoutMs: 180_000 });
    await writeFile(path.join(dir, f.name), buf);
    files.push({ name: f.name, url: f.url, bytes: buf.length, sha256: sha256(buf) });
    console.log(`  ✓ ${f.name} (${(buf.length / 1e6).toFixed(1)} MB)`);
  }
  return { sourceId, status: "ingested", retrievedAt: new Date().toISOString(), dir: path.relative(RAW_DIR, dir), files, detail: "Downloaded from official repository." };
}

async function fetchWorldBank(prev: SnapshotRecord | undefined): Promise<SnapshotRecord> {
  const dir = path.join(RAW_DIR, "world-bank-wdi", today);
  await ensureDir(dir);
  const codes = INDICATORS.filter((d) => d.sourceId === "world-bank-wdi").map((d) => d.sourceField);
  const endYear = new Date().getUTCFullYear();
  const files: SnapshotRecord["files"] = [];
  const failed: string[] = [];
  // Probe once so a blocked host fails fast instead of retrying every series.
  await probe("https://api.worldbank.org/v2/indicator/SP.POP.TOTL?format=json");

  // A series already downloaded today (e.g. by an interrupted run) is reused after a checksum check,
  // so retries only hit the API for what is still missing.
  const reusable = new Map((prev?.dir === path.relative(RAW_DIR, dir) ? prev.files : []).map((f) => [f.name, f]));

  const fetchSeries = async (code: string) => {
    const name = `${code}.json`;
    const prior = reusable.get(name);
    if (await exists(path.join(dir, name))) {
      const body = await readFile(path.join(dir, name), "utf8");
      // Reuse a complete series written earlier today: either recorded in the manifest with the same
      // checksum, or written by a run that later failed (file is only written after all pages arrived).
      const parsed = (() => { try { return JSON.parse(body) as { code?: string; observations?: unknown[] }; } catch { return null; } })();
      if ((prior && sha256(body) === prior.sha256) || (!prior && parsed?.code === code && Array.isArray(parsed.observations))) {
        files.push(prior ?? { name, url: `https://api.worldbank.org/v2/country/all/indicator/${encodeURIComponent(code)}?format=json`, bytes: body.length, sha256: sha256(body) });
        console.log(`  ↺ ${code} (reused from earlier run today)`);
        return;
      }
    }
    const pages: unknown[] = [];
    let page = 1;
    let totalPages = 1;
    do {
      const url = `https://api.worldbank.org/v2/country/all/indicator/${encodeURIComponent(code)}?format=json&per_page=2000&date=${YEAR_MIN}:${endYear}&page=${page}`;
      const json = JSON.parse((await fetchWithRetry(url, { retries: 5 })).toString("utf8"));
      if (!Array.isArray(json) || json.length < 2) throw new Error(`Unexpected WB payload for ${code}: ${JSON.stringify(json).slice(0, 200)}`);
      totalPages = json[0].pages ?? 1;
      pages.push(...json[1]);
      page++;
      await sleep(400); // be gentle with the API between pages
    } while (page <= totalPages);
    const metaUrl = `https://api.worldbank.org/v2/indicator/${encodeURIComponent(code)}?format=json`;
    const meta = JSON.parse((await fetchWithRetry(metaUrl)).toString("utf8"));
    const body = JSON.stringify({ code, retrievedAt: new Date().toISOString(), meta: meta?.[1]?.[0] ?? null, observations: pages });
    await writeFile(path.join(dir, name), body);
    files.push({ name, url: metaUrl.replace("/indicator/", "/country/all/indicator/"), bytes: body.length, sha256: sha256(body) });
    console.log(`  ✓ ${code} (${pages.length} rows)`);
  };

  // Sequential with a pause: the API's edge returns 502 under bursts of "all countries" queries.
  // Circuit breaker: after 3 consecutive failures the API is treated as down for this run.
  let consecutive = 0;
  for (const code of codes) {
    if (consecutive >= 3) {
      failed.push(code);
      continue;
    }
    try {
      await fetchSeries(code);
      consecutive = 0;
    } catch (err) {
      failed.push(code);
      consecutive++;
      console.log(`  ✗ ${code}: ${(err as Error).message}`);
    }
    await sleep(1500);
  }
  if (consecutive >= 3) console.log(`  ⏸ Stopped after 3 consecutive failures; ${failed.length} series not retrieved this run.`);
  if (files.length === 0) throw new Error(`All ${codes.length} World Bank series failed (first: ${failed[0]}).`);
  files.sort((a, b) => a.name.localeCompare(b.name));
  const detail = failed.length
    ? `${files.length} of ${codes.length} series via World Bank Indicators API v2; not retrieved this run: ${failed.join(", ")}.`
    : `${files.length} series via World Bank Indicators API v2.`;
  return { sourceId: "world-bank-wdi", status: "ingested", retrievedAt: new Date().toISOString(), dir: path.relative(RAW_DIR, dir), files, detail };
}

/**
 * UN Comtrade public preview endpoint (no key, ≤500 records per call). Scope: annual,
 * HS classification, commodity TOTAL, export and import flows for a documented reporter subset.
 */
async function fetchComtrade(): Promise<SnapshotRecord> {
  const dir = path.join(RAW_DIR, "un-comtrade", today);
  await ensureDir(dir);
  const key = process.env.TELLURIVIA_COMTRADE_KEY?.trim();
  const base = key ? "https://comtradeapi.un.org/data/v1/get/C/A/HS" : "https://comtradeapi.un.org/public/v1/preview/C/A/HS";
  const files: SnapshotRecord["files"] = [];
  const period = new Date().getUTCFullYear() - 2;
  await probe(`${base}?reporterCode=842&period=${period}&flowCode=X&cmdCode=TOTAL&partnerCode=0`, key ? { "Ocp-Apim-Subscription-Key": key } : undefined);
  for (const r of COMTRADE_REPORTERS) {
    const url = `${base}?reporterCode=${r.m49}&period=${period}&flowCode=X,M&cmdCode=TOTAL&includeDesc=true`;
    const buf = await fetchWithRetry(url, { headers: key ? { "Ocp-Apim-Subscription-Key": key } : undefined });
    const name = `${r.iso3}-${period}.json`;
    await writeFile(path.join(dir, name), buf);
    files.push({ name, url: url.replace(/subscription-key=[^&]+/i, ""), bytes: buf.length, sha256: sha256(buf) });
    console.log(`  ✓ ${r.iso3} ${period}`);
    await new Promise((res) => setTimeout(res, 1100)); // respect public rate limits
  }
  return { sourceId: "un-comtrade", status: "ingested", retrievedAt: new Date().toISOString(), dir: path.relative(RAW_DIR, dir), files, detail: `${files.length} reporter files, period ${period}.` };
}

async function main() {
  const manifest = await loadManifest();
  const jobs: [string, () => Promise<SnapshotRecord>][] = [
    ["owid-co2", () => fetchFiles("owid-co2")],
    ["owid-energy", () => fetchFiles("owid-energy")],
    ["world-bank-wdi", () => fetchWorldBank(manifest["world-bank-wdi"])],
    ["un-comtrade", fetchComtrade],
  ];
  for (const [id, job] of jobs) {
    if (only.length && !only.includes(id)) continue;
    console.log(`→ ${id}`);
    try {
      manifest[id] = await job();
    } catch (err) {
      const blocked = err instanceof FetchBlockedError;
      const prev = manifest[id];
      const detail = `${blocked ? "Blocked" : "Failed"} on ${today}: ${(err as Error).message}`;
      console.warn(`  ✗ ${detail}`);
      // Keep last-known-good snapshot; only annotate.
      manifest[id] = prev?.status === "ingested"
        ? { ...prev, detail: `${prev.detail} Latest refresh attempt: ${detail}` }
        : { sourceId: id, status: blocked ? "blocked" : "failed", retrievedAt: null, dir: null, files: [], detail };
    }
  }
  await writeJson(SNAPSHOT_MANIFEST, manifest, true);
  console.log(`Snapshot manifest written: ${SNAPSHOT_MANIFEST}`);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
