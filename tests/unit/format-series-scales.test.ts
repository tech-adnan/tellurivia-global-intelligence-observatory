import { describe, expect, it } from "vitest";
import { formatCompact, formatValue, formatSigned } from "@/lib/format";
import { contiguousRuns, gapYears, latest, rank, valueAt } from "@/lib/series";
import { computeDomain, makeColorScale, MISSING_FILL } from "@/lib/scales";

describe("formatting", () => {
  it("formats compact magnitudes", () => {
    expect(formatCompact(1_450_935_785)).toBe("1.5B");
    expect(formatCompact(2_500)).toBe("2.5k");
  });
  it("labels missing values explicitly", () => {
    expect(formatValue(null, { precision: 1, unitShort: "%" })).toBe("No data");
    expect(formatValue(19.81, { precision: 1, unitShort: "%" })).toBe("19.8%");
    expect(formatValue(3.21, { precision: 2, unitShort: "t/person" })).toBe("3.21 t/person");
  });
  it("uses a true minus sign", () => {
    expect(formatSigned(-2.5)).toBe("−2.5");
    expect(formatSigned(2.5)).toBe("+2.5");
  });
});

describe("series and missingness", () => {
  const years = [2000, 2001, 2002, 2003, 2004];
  const s = [1, null, 3, 0, null];
  it("never treats missing as zero", () => {
    expect(valueAt(years, s, 2001)).toBeNull();
    expect(valueAt(years, s, 2003)).toBe(0);
    expect(latest(years, s)).toEqual({ year: 2003, value: 0 });
    expect(latest(years, s, 2002)).toEqual({ year: 2002, value: 3 });
  });
  it("splits runs at gaps and lists interior gaps", () => {
    expect(contiguousRuns(years, s)).toHaveLength(2);
    expect(gapYears(years, s)).toEqual([2001]);
  });
  it("ranks excluding missing", () => {
    expect(rank([{ id: "a", value: null }, { id: "b", value: 2 }, { id: "c", value: 5 }]).map((r) => r.id)).toEqual(["c", "b"]);
  });
});

describe("colour scales", () => {
  it("assigns a distinct missing colour", () => {
    const sc = makeColorScale({ palette: "sequential", scale: "linear", domain: [0, 100] });
    expect(sc.color(null)).toBe(MISSING_FILL);
    expect(sc.color(50)).not.toBe(MISSING_FILL);
  });
  it("centres diverging scales on the midpoint", () => {
    const sc = makeColorScale({ palette: "diverging", scale: "linear", domain: [-4, 10], midpoint: 0 });
    expect(sc.position(0)).toBeCloseTo(0.5);
    expect(sc.domain).toEqual([-10, 10]);
  });
  it("clamps outliers and discloses it", () => {
    const vals = Array.from({ length: 100 }, (_, i) => i);
    vals.push(100000);
    const { domain, clamped } = computeDomain({ series: { a: vals } }, { log: false });
    expect(clamped).toBe(true);
    expect(domain[1]).toBeLessThan(1000);
  });
  it("excludes non-positive values from log domains", () => {
    const { domain } = computeDomain({ series: { a: [0, -1, 10, 1000] } }, { log: true });
    expect(domain[0]).toBeGreaterThan(0);
  });
});
