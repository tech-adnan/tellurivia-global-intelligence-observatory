/**
 * CSV export with spreadsheet formula-injection protection (Directive §31, OWASP CSV injection).
 * Any cell starting with = + - @ tab or CR is prefixed with an apostrophe, except plain numbers.
 */
const DANGEROUS = /^[=+\-@\t\r]/;

export function escapeCsvCell(value: unknown): string {
  if (value === null || value === undefined) return "";
  if (typeof value === "number") return Number.isFinite(value) ? String(value) : "";
  let s = String(value);
  if (DANGEROUS.test(s) && !/^-?\d+(\.\d+)?(e[+-]?\d+)?$/i.test(s)) s = `'${s}`;
  if (/[",\n\r]/.test(s)) s = `"${s.replace(/"/g, '""')}"`;
  return s;
}

export function toCsv(rows: unknown[][]): string {
  return rows.map((r) => r.map(escapeCsvCell).join(",")).join("\r\n") + "\r\n";
}

/** Metadata header lines (as leading comment-style rows) so exports remain self-describing. */
export function csvWithMetadata(meta: Record<string, string>, header: string[], rows: unknown[][]): string {
  const metaRows = Object.entries(meta).map(([k, v]) => [`# ${k}`, v]);
  return toCsv([...metaRows, [], header, ...rows]);
}

export function safeFilename(s: string): string {
  return s.replace(/[^a-z0-9._-]+/gi, "-").replace(/\.{2,}/g, "").replace(/-+/g, "-").replace(/^[-.]+|[-.]+$/g, "").toLowerCase().slice(0, 120);
}

export function downloadText(filename: string, text: string, mime = "text/csv;charset=utf-8") {
  const blob = new Blob([text], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
