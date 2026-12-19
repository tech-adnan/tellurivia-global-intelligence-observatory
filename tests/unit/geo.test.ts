import { describe, expect, it } from "vitest";
import { focusAltitude, greatCircleInterpolate, haversineKm, lngDelta, lngLatToVector3, vector3ToLngLat, wrapLng } from "@/lib/geo/sphere";

describe("geographic math", () => {
  it("maps cardinal points with the three-globe convention", () => {
    const p0 = lngLatToVector3(0, 0);
    expect(p0.z).toBeCloseTo(1);
    expect(p0.x).toBeCloseTo(0);
    const p90 = lngLatToVector3(90, 0);
    expect(p90.x).toBeCloseTo(1);
    const np = lngLatToVector3(45, 90);
    expect(np.y).toBeCloseTo(1);
  });
  it("round-trips lat/lng through Cartesian coordinates", () => {
    for (const [lng, lat] of [[77.2, 28.6], [-122.4, 37.8], [179.9, -16.5], [-179.9, 64.2], [0, -89]]) {
      const v = lngLatToVector3(lng, lat, 100);
      const [lng2, lat2] = vector3ToLngLat(v.x, v.y, v.z);
      expect(lat2).toBeCloseTo(lat, 6);
      expect(Math.abs(lngDelta(lng, lng2))).toBeLessThan(1e-6);
    }
  });
  it("wraps longitudes and handles the antimeridian", () => {
    expect(wrapLng(190)).toBeCloseTo(-170);
    expect(wrapLng(-190)).toBeCloseTo(170);
    expect(wrapLng(180)).toBe(-180);
    expect(lngDelta(179, -179)).toBeCloseTo(2);
    expect(lngDelta(-179, 179)).toBeCloseTo(-2);
  });
  it("computes great-circle distances", () => {
    // London–New York ≈ 5570 km
    expect(haversineKm([-0.1276, 51.5072], [-74.006, 40.7128])).toBeGreaterThan(5500);
    expect(haversineKm([-0.1276, 51.5072], [-74.006, 40.7128])).toBeLessThan(5650);
  });
  it("interpolates along the short arc across the antimeridian", () => {
    const mid = greatCircleInterpolate([170, 0], [-170, 0], 0.5);
    expect(Math.abs(mid[0])).toBeCloseTo(180, 4);
    expect(mid[1]).toBeCloseTo(0, 6);
  });
  it("chooses higher camera altitudes for larger countries", () => {
    expect(focusAltitude(17_098_242)).toBeGreaterThan(focusAltitude(41_284));
    expect(focusAltitude(null)).toBe(1.6);
  });
});
