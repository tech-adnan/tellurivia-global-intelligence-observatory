/**
 * Scenario 2 — Electricity mix adjustment (Directive §26).
 * Weighted-average lifecycle intensity = Σ(shareᵢ × factorᵢ) / 100, with shares summing to 100%.
 * Concerns ELECTRICITY GENERATION only — not total energy, not total national emissions.
 */
export type ElecSource = "coal" | "gas" | "oil" | "nuclear" | "hydro" | "solar" | "wind" | "bio_other";

export interface EmissionFactor {
  source: ElecSource;
  label: string;
  /** Lifecycle gCO₂e/kWh. */
  factor: number;
  basis: "ipcc-ar5-median" | "illustrative";
  note: string;
}

/**
 * IPCC AR5 WGIII (2014), Annex III, Table A.III.2 — lifecycle emissions, median values (gCO₂eq/kWh).
 * Oil is not tabulated there; its default is an explicitly illustrative assumption.
 */
export const EMISSION_FACTORS: EmissionFactor[] = [
  { source: "coal", label: "Coal", factor: 820, basis: "ipcc-ar5-median", note: "Coal — pulverised coal, median lifecycle." },
  { source: "gas", label: "Gas", factor: 490, basis: "ipcc-ar5-median", note: "Gas — combined cycle, median lifecycle." },
  { source: "oil", label: "Oil", factor: 650, basis: "illustrative", note: "Not tabulated in AR5 Table A.III.2; illustrative assumption between gas and coal. Adjust to test sensitivity." },
  { source: "nuclear", label: "Nuclear", factor: 12, basis: "ipcc-ar5-median", note: "Nuclear, median lifecycle." },
  { source: "hydro", label: "Hydro", factor: 24, basis: "ipcc-ar5-median", note: "Hydropower, median lifecycle (reservoir emissions vary widely)." },
  { source: "solar", label: "Solar", factor: 48, basis: "ipcc-ar5-median", note: "Solar PV — utility scale, median lifecycle." },
  { source: "wind", label: "Wind", factor: 11, basis: "ipcc-ar5-median", note: "Wind onshore, median lifecycle." },
  { source: "bio_other", label: "Bio & other", factor: 230, basis: "ipcc-ar5-median", note: "Biomass — dedicated, median lifecycle; applied to all 'bioenergy & other renewables' as an approximation." },
];

export type Mix = Record<ElecSource, number>;

export const SHARE_TOLERANCE = 0.5; // percentage points (source rounding)

export function sumShares(mix: Mix): number {
  return Object.values(mix).reduce((a, b) => a + b, 0);
}

export function validateMix(mix: Mix): string[] {
  const errs: string[] = [];
  for (const [k, v] of Object.entries(mix)) if (!Number.isFinite(v) || v < 0 || v > 100) errs.push(`${k} share must be between 0 and 100%.`);
  const s = sumShares(mix);
  if (Math.abs(s - 100) > SHARE_TOLERANCE) errs.push(`Shares sum to ${s.toFixed(1)}%; they must sum to 100%.`);
  return errs;
}

/** Rescale shares proportionally so they sum to exactly 100 (all-zero → error). */
export function normaliseMix(mix: Mix): Mix {
  const s = sumShares(mix);
  if (s <= 0) throw new Error("Cannot normalise an empty mix.");
  return Object.fromEntries(Object.entries(mix).map(([k, v]) => [k, (v / s) * 100])) as Mix;
}

export function weightedIntensity(mix: Mix, factors: Record<ElecSource, number>): number {
  const errs = validateMix(mix);
  if (errs.length) throw new Error(errs.join(" "));
  return (Object.keys(mix) as ElecSource[]).reduce((acc, k) => acc + (mix[k] * factors[k]) / 100, 0);
}

/** Change in intensity per +1 percentage point of a source replacing the rest proportionally. */
export function marginalEffects(mix: Mix, factors: Record<ElecSource, number>): Record<ElecSource, number> {
  const base = weightedIntensity(mix, factors);
  const out = {} as Record<ElecSource, number>;
  for (const k of Object.keys(mix) as ElecSource[]) {
    const others = 100 - mix[k];
    if (others <= 0) {
      out[k] = 0;
      continue;
    }
    const shifted = Object.fromEntries(Object.entries(mix).map(([j, v]) => [j, j === k ? v + 1 : v - (v / others) * 1])) as Mix;
    out[k] = weightedIntensity(shifted, factors) - base;
  }
  return out;
}

/** Range of results when every factor varies by ±pct (uniform uncertainty band). */
export function factorSensitivity(mix: Mix, factors: Record<ElecSource, number>, pct = 0.25): [number, number] {
  const lo = Object.fromEntries(Object.entries(factors).map(([k, f]) => [k, f * (1 - pct)])) as Record<ElecSource, number>;
  const hi = Object.fromEntries(Object.entries(factors).map(([k, f]) => [k, f * (1 + pct)])) as Record<ElecSource, number>;
  return [weightedIntensity(mix, lo), weightedIntensity(mix, hi)];
}
