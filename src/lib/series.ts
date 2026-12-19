/** Series helpers. Missing values are null and are never treated as zero or interpolated. */

export type Series = (number | null)[];

export interface Point {
  year: number;
  value: number;
}

export function latest(years: number[], series: Series | undefined, atOrBefore?: number): Point | null {
  if (!series) return null;
  for (let i = series.length - 1; i >= 0; i--) {
    const v = series[i];
    if (v !== null && (atOrBefore === undefined || years[i] <= atOrBefore)) return { year: years[i], value: v };
  }
  return null;
}

export function valueAt(years: number[], series: Series | undefined, year: number): number | null {
  if (!series) return null;
  const i = years.indexOf(year);
  return i < 0 ? null : series[i] ?? null;
}

/** Years for which at least one entity has a value. */
export function yearsWithData(years: number[], all: Record<string, Series>): number[] {
  return years.filter((_, i) => Object.values(all).some((s) => s[i] !== null));
}

/** Split a series into contiguous runs so that charts draw explicit gaps. */
export function contiguousRuns(years: number[], series: Series): Point[][] {
  const runs: Point[][] = [];
  let cur: Point[] = [];
  series.forEach((v, i) => {
    if (v === null) {
      if (cur.length) runs.push(cur);
      cur = [];
    } else cur.push({ year: years[i], value: v });
  });
  if (cur.length) runs.push(cur);
  return runs;
}

export function gapYears(years: number[], series: Series): number[] {
  const first = series.findIndex((v) => v !== null);
  if (first < 0) return [];
  let last = series.length - 1;
  while (last > 0 && series[last] === null) last--;
  return years.filter((_, i) => i > first && i < last && series[i] === null);
}

export function rank(entries: { id: string; value: number | null }[], dir: "desc" | "asc" = "desc") {
  return entries
    .filter((e): e is { id: string; value: number } => e.value !== null)
    .sort((a, b) => (dir === "desc" ? b.value - a.value : a.value - b.value));
}

export function percentile(sorted: number[], p: number): number {
  if (!sorted.length) return NaN;
  const idx = (sorted.length - 1) * p;
  const lo = Math.floor(idx);
  const hi = Math.ceil(idx);
  return sorted[lo] + (sorted[hi] - sorted[lo]) * (idx - lo);
}

export function median(values: number[]): number | null {
  if (!values.length) return null;
  return percentile([...values].sort((a, b) => a - b), 0.5);
}
