import { describe, expect, it } from "vitest";
import { computeTradeExposure, ScenarioInputError } from "@/lib/scenarios/trade-exposure";
import { EMISSION_FACTORS, factorSensitivity, marginalEffects, normaliseMix, validateMix, weightedIntensity, type Mix } from "@/lib/scenarios/electricity-mix";
import { adjustGroups, dependencyRatios, oldAgeSweep } from "@/lib/scenarios/dependency";

const factors = Object.fromEntries(EMISSION_FACTORS.map((f) => [f.source, f.factor])) as Record<keyof Mix, number>;
const zero: Mix = { coal: 0, gas: 0, oil: 0, nuclear: 0, hydro: 0, solar: 0, wind: 0, bio_other: 0 };

describe("trade exposure", () => {
  it("multiplies baseline by shock fraction", () => {
    const r = computeTradeExposure({ baselineValue: 1_000_000, shockFraction: 0.25, totalExports: 10_000_000 });
    expect(r.exposure).toBe(250_000);
    expect(r.remaining).toBe(750_000);
    expect(r.shareOfTotalExports).toBeCloseTo(2.5);
  });
  it("returns null share when total exports are zero or absent", () => {
    expect(computeTradeExposure({ baselineValue: 0, shockFraction: 0.5, totalExports: 0 }).shareOfTotalExports).toBeNull();
    expect(computeTradeExposure({ baselineValue: 5, shockFraction: 0.5 }).shareOfTotalExports).toBeNull();
  });
  it("rejects invalid inputs", () => {
    expect(() => computeTradeExposure({ baselineValue: -1, shockFraction: 0.1 })).toThrow(ScenarioInputError);
    expect(() => computeTradeExposure({ baselineValue: 1, shockFraction: 1.2 })).toThrow(ScenarioInputError);
    expect(() => computeTradeExposure({ baselineValue: 20, shockFraction: 0.1, totalExports: 10 })).toThrow(/cannot exceed/);
  });
});

describe("electricity mix", () => {
  it("computes the weighted average for a known example", () => {
    // 50% coal + 50% wind = (820 + 11) / 2 = 415.5
    expect(weightedIntensity({ ...zero, coal: 50, wind: 50 }, factors)).toBeCloseTo(415.5);
    expect(weightedIntensity({ ...zero, nuclear: 100 }, factors)).toBeCloseTo(12);
  });
  it("rejects shares that do not sum to 100", () => {
    expect(validateMix({ ...zero, coal: 60 })).toHaveLength(1);
    expect(() => weightedIntensity({ ...zero, coal: 60 }, factors)).toThrow(/sum/);
    expect(validateMix({ ...zero, coal: 99.7 })).toHaveLength(0); // within rounding tolerance
  });
  it("normalises proportionally and refuses empty mixes", () => {
    const n = normaliseMix({ ...zero, coal: 30, gas: 10 });
    expect(n.coal).toBeCloseTo(75);
    expect(n.gas).toBeCloseTo(25);
    expect(() => normaliseMix(zero)).toThrow();
  });
  it("reports marginal effects with the expected sign", () => {
    const m = marginalEffects({ ...zero, coal: 50, solar: 50 }, factors);
    expect(m.coal).toBeGreaterThan(0);
    expect(m.solar).toBeLessThan(0);
  });
  it("brackets the result under factor uncertainty", () => {
    const mix = { ...zero, gas: 100 };
    const [lo, hi] = factorSensitivity(mix, factors, 0.1);
    expect(lo).toBeCloseTo(441);
    expect(hi).toBeCloseTo(539);
  });
});

describe("dependency ratio", () => {
  it("matches the textbook definition", () => {
    const r = dependencyRatios({ young: 30, working: 100, old: 20 });
    expect(r.total).toBe(50);
    expect(r.youth).toBe(30);
    expect(r.oldAge).toBe(20);
  });
  it("returns null for a zero working-age denominator", () => {
    expect(dependencyRatios({ young: 1, working: 0, old: 1 }).total).toBeNull();
  });
  it("applies percentage adjustments and sweeps", () => {
    const g = adjustGroups({ young: 30, working: 100, old: 20 }, { old: 50 });
    expect(g.old).toBe(30);
    const sweep = oldAgeSweep({ young: 30, working: 100, old: 20 }, [0, 100]);
    expect(sweep[1].total).toBe(70);
  });
  it("rejects negative populations", () => {
    expect(() => dependencyRatios({ young: -1, working: 1, old: 1 })).toThrow();
  });
});
