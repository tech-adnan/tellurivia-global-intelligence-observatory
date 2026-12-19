/**
 * Colour scales for choropleths and charts (Directive §08, §20).
 * - Sequential: dark observatory blue → intelligence blue → signal teal → data amber
 *   (monotonic lightness, readable for common colour-vision deficiencies).
 * - Diverging: blue (below midpoint) ↔ neutral slate ↔ amber (above) — never red/green.
 * - Missing data: distinct low-luminance fill plus hatch pattern in 2D, legend entry always shown.
 * Domains are fixed across all years of an indicator during playback (comparable scales).
 */
import { scaleLinear, scaleLog, scaleSymlog } from "d3-scale";
import { interpolateRgbBasis } from "d3-interpolate";
import type { IndicatorSeriesArtifact } from "./data/schemas";
import { percentile } from "./series";

export const SEQUENTIAL_STOPS = ["#1a3d63", "#1f5d99", "#3d8fe0", "#49d6cb", "#bfe3a4", "#e9b66d"];
export const DIVERGING_STOPS = ["#2b6fc9", "#69a6f0", "#5b6778", "#e0b46f", "#f2d29a"];
export const MISSING_FILL = "#2b323c"; // neutral grey: distinct from the blue low end of every scale

/** Categorical palette for up to 6 series (comparison, timeline). Order maximises separation. */
export const CATEGORICAL = ["#4f9dff", "#e9b66d", "#49d6cb", "#c792ea", "#f07f6e", "#a7b4c6"];
/** Dash patterns paired with categorical colours so series are distinguishable without colour. */
export const DASHES = ["", "6 3", "2 3", "10 3 2 3", "1 2", "12 4"];

const seqInterp = interpolateRgbBasis(SEQUENTIAL_STOPS);
const divInterp = interpolateRgbBasis(DIVERGING_STOPS);

export interface ColorScale {
  kind: "sequential" | "diverging";
  scaleType: "linear" | "log" | "symlog";
  domain: [number, number];
  midpoint: number | null;
  clamped: boolean;
  color: (v: number | null | undefined) => string;
  /** Normalised position 0..1 for legends. */
  position: (v: number) => number;
  ticks: number[];
}

export function computeDomain(artifact: Pick<IndicatorSeriesArtifact, "series">, opts: { log: boolean; excludeIds?: string[] }): { domain: [number, number]; clamped: boolean } {
  const vals: number[] = [];
  for (const [id, s] of Object.entries(artifact.series)) {
    if (opts.excludeIds?.includes(id)) continue;
    for (const v of s) if (v !== null && (!opts.log || v > 0)) vals.push(v);
  }
  if (!vals.length) return { domain: [0, 1], clamped: false };
  vals.sort((a, b) => a - b);
  // Clamp to 2nd–98th percentile so a single outlier (e.g. hyperinflation) does not flatten the map.
  const lo = percentile(vals, 0.02);
  const hi = percentile(vals, 0.98);
  const clamped = lo > vals[0] || hi < vals[vals.length - 1];
  return { domain: lo === hi ? [lo, lo + 1] : [lo, hi], clamped };
}

export function makeColorScale(params: {
  palette: "sequential" | "diverging";
  scale: "linear" | "log";
  domain: [number, number];
  midpoint?: number | null;
  clamped?: boolean;
}): ColorScale {
  const { palette, domain } = params;
  const midpoint = palette === "diverging" ? params.midpoint ?? 0 : null;
  if (palette === "diverging") {
    const m = midpoint!;
    const ext = Math.max(Math.abs(domain[0] - m), Math.abs(domain[1] - m)) || 1;
    const useSymlog = params.scale === "log";
    const s = useSymlog
      ? scaleSymlog().domain([m - ext, m + ext]).range([0, 1]).clamp(true)
      : scaleLinear().domain([m - ext, m + ext]).range([0, 1]).clamp(true);
    return {
      kind: "diverging",
      scaleType: useSymlog ? "symlog" : "linear",
      domain: [m - ext, m + ext],
      midpoint: m,
      clamped: !!params.clamped,
      color: (v) => (v === null || v === undefined || !Number.isFinite(v) ? MISSING_FILL : divInterp(s(v))),
      position: (v) => s(v),
      ticks: [m - ext, m - ext / 2, m, m + ext / 2, m + ext],
    };
  }
  const log = params.scale === "log" && domain[0] > 0;
  const s = log ? scaleLog().domain(domain).range([0, 1]).clamp(true) : scaleLinear().domain(domain).range([0, 1]).clamp(true);
  const ticks = log ? logTicks(domain) : (s as ReturnType<typeof scaleLinear>).ticks(5);
  return {
    kind: "sequential",
    scaleType: log ? "log" : "linear",
    domain,
    midpoint: null,
    clamped: !!params.clamped,
    color: (v) => (v === null || v === undefined || !Number.isFinite(v) || (log && v <= 0) ? MISSING_FILL : seqInterp(s(v))),
    position: (v) => s(v),
    ticks,
  };
}

function logTicks([a, b]: [number, number]): number[] {
  const out: number[] = [];
  for (let e = Math.floor(Math.log10(a)); e <= Math.ceil(Math.log10(b)); e++) {
    const t = 10 ** e;
    if (t >= a && t <= b) out.push(t);
  }
  if (out.length < 2) return [a, b];
  return out;
}

export function sequentialColor(t: number) {
  return seqInterp(Math.max(0, Math.min(1, t)));
}
