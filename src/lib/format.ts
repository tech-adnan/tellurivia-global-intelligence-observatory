/** Presentation formatting. Raw values are never mutated; formatting happens only at render. */

const SI: [number, string][] = [
  [1e12, "T"],
  [1e9, "B"],
  [1e6, "M"],
  [1e3, "k"],
];

export function formatCompact(v: number, digits = 1): string {
  const a = Math.abs(v);
  for (const [n, s] of SI) if (a >= n) return `${trimZeros((v / n).toFixed(digits))}${s}`;
  return trimZeros(v.toFixed(a < 10 ? Math.max(digits, 1) : digits));
}

export function formatNumber(v: number | null | undefined, precision = 1): string {
  if (v === null || v === undefined || !Number.isFinite(v)) return "—";
  return v.toLocaleString("en-US", { minimumFractionDigits: 0, maximumFractionDigits: precision });
}

/** Format an indicator value with its unit; large magnitudes become compact (1.2B). */
export function formatValue(v: number | null | undefined, opts: { precision: number; unitShort: string }): string {
  if (v === null || v === undefined || !Number.isFinite(v)) return "No data";
  const a = Math.abs(v);
  const body = a >= 1e6 ? formatCompact(v, 2) : formatNumber(v, opts.precision);
  return opts.unitShort === "%" || opts.unitShort.startsWith("% ") ? `${body}${opts.unitShort === "%" ? "%" : " " + opts.unitShort}` : `${body} ${opts.unitShort}`;
}

export function formatSigned(v: number, precision = 1): string {
  const s = formatNumber(Math.abs(v), precision);
  return v > 0 ? `+${s}` : v < 0 ? `−${s}` : s;
}

export function trimZeros(s: string): string {
  return s.includes(".") ? s.replace(/\.?0+$/, "") : s;
}

export function formatDate(iso: string): string {
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? iso : d.toLocaleDateString("en-GB", { year: "numeric", month: "long", day: "numeric", timeZone: "UTC" });
}
