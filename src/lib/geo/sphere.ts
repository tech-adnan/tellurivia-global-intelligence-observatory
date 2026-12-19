/**
 * Geographic math shared by the 3D globe and tests (Directive §12, §20).
 * Convention matches three-globe: y-up, longitude 0 on +z, longitude +90 on +x.
 */
export type LngLat = [number, number];

const DEG = Math.PI / 180;

export function clampLat(lat: number): number {
  return Math.max(-90, Math.min(90, lat));
}

/** Wrap longitude into [-180, 180). Handles antimeridian crossings. */
export function wrapLng(lng: number): number {
  const w = ((((lng + 180) % 360) + 360) % 360) - 180;
  return w === 180 ? -180 : w;
}

/** Latitude/longitude (degrees) → Cartesian on a sphere of radius r (three-globe convention). */
export function lngLatToVector3(lng: number, lat: number, r = 1): { x: number; y: number; z: number } {
  const phi = (90 - clampLat(lat)) * DEG;
  const theta = (90 - wrapLng(lng)) * DEG;
  return {
    x: r * Math.sin(phi) * Math.cos(theta),
    y: r * Math.cos(phi),
    z: r * Math.sin(phi) * Math.sin(theta),
  };
}

/** Inverse of lngLatToVector3. */
export function vector3ToLngLat(x: number, y: number, z: number): LngLat {
  const r = Math.hypot(x, y, z) || 1;
  const lat = 90 - Math.acos(Math.max(-1, Math.min(1, y / r))) / DEG;
  const lng = 90 - Math.atan2(z, x) / DEG;
  return [wrapLng(lng), lat];
}

/** Great-circle distance in kilometres (haversine, mean Earth radius 6371 km). */
export function haversineKm([lng1, lat1]: LngLat, [lng2, lat2]: LngLat): number {
  const dLat = (lat2 - lat1) * DEG;
  const dLng = (lng2 - lng1) * DEG;
  const a = Math.sin(dLat / 2) ** 2 + Math.cos(lat1 * DEG) * Math.cos(lat2 * DEG) * Math.sin(dLng / 2) ** 2;
  return 2 * 6371 * Math.asin(Math.min(1, Math.sqrt(a)));
}

/** Shortest signed longitudinal difference b − a in degrees, across the antimeridian. */
export function lngDelta(a: number, b: number): number {
  return wrapLng(b - a);
}

/** Point along the great circle between a and b at fraction t (spherical linear interpolation). */
export function greatCircleInterpolate(a: LngLat, b: LngLat, t: number): LngLat {
  const va = lngLatToVector3(a[0], a[1]);
  const vb = lngLatToVector3(b[0], b[1]);
  const dot = Math.max(-1, Math.min(1, va.x * vb.x + va.y * vb.y + va.z * vb.z));
  const omega = Math.acos(dot);
  if (omega < 1e-9) return a;
  const s = Math.sin(omega);
  const k1 = Math.sin((1 - t) * omega) / s;
  const k2 = Math.sin(t * omega) / s;
  return vector3ToLngLat(k1 * va.x + k2 * vb.x, k1 * va.y + k2 * vb.y, k1 * va.z + k2 * vb.z);
}

/**
 * Camera altitude that frames an entity: larger countries get a higher altitude.
 * Area in km²; result in globe radii above the surface.
 */
export function focusAltitude(areaKm2: number | null): number {
  if (!areaKm2 || areaKm2 <= 0) return 1.6;
  const a = Math.log10(areaKm2); // ~2 (tiny) .. ~7.2 (Russia)
  return Math.max(0.9, Math.min(2.6, 0.35 * a - 0.2));
}
