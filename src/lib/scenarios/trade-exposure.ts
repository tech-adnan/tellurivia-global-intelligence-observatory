/**
 * Scenario 1 — Trade exposure shock (Directive §26).
 * Direct exposure = baseline bilateral trade value × user-selected shock fraction.
 * This is arithmetic on a stated baseline. It does NOT infer GDP, employment or welfare impact.
 */
export interface TradeExposureInput {
  /** Baseline bilateral flow value, US$ (≥ 0). */
  baselineValue: number;
  /** Fraction of the flow assumed disrupted, 0–1. */
  shockFraction: number;
  /** Optional: reporter's total exports (US$) to express exposure as a share. */
  totalExports?: number | null;
}

export interface TradeExposureResult {
  exposure: number;
  remaining: number;
  shareOfTotalExports: number | null;
  sensitivity: { fraction: number; exposure: number }[];
}

export class ScenarioInputError extends Error {}

export function computeTradeExposure(input: TradeExposureInput): TradeExposureResult {
  const { baselineValue, shockFraction, totalExports } = input;
  if (!Number.isFinite(baselineValue) || baselineValue < 0) throw new ScenarioInputError("Baseline value must be a non-negative number (US$).");
  if (!Number.isFinite(shockFraction) || shockFraction < 0 || shockFraction > 1) throw new ScenarioInputError("Shock fraction must be between 0% and 100%.");
  if (totalExports != null && (!Number.isFinite(totalExports) || totalExports < 0)) throw new ScenarioInputError("Total exports must be a non-negative number (US$).");
  if (totalExports != null && totalExports > 0 && baselineValue > totalExports) throw new ScenarioInputError("Bilateral value cannot exceed total exports.");
  const exposure = baselineValue * shockFraction;
  return {
    exposure,
    remaining: baselineValue - exposure,
    shareOfTotalExports: totalExports ? (exposure / totalExports) * 100 : null, // zero/absent denominator → null
    sensitivity: [0.05, 0.1, 0.25, 0.5, 1].map((f) => ({ fraction: f, exposure: baselineValue * f })),
  };
}
