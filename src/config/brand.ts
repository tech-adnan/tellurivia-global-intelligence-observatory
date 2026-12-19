/**
 * Centralised TELLURIVIA brand and public-URL configuration (Directive §41.4).
 * Every user-facing reference to the product name, tagline, metadata or brand asset path
 * must come from this module so that the identity can be changed in one place.
 */

export interface BrandAssets {
  /** Primary horizontal lockup (supplied raster artwork, optimised). */
  readonly logoPrimary: string;
  /** Lockup for dark backgrounds (the supplied artwork is designed for dark surfaces). */
  readonly logoDark: string;
  /** Lockup for light backgrounds (derived: wordmark colour adapted, symbol untouched). */
  readonly logoLight: string;
  /** Standalone symbol cropped from the supplied artwork. */
  readonly symbol: string;
  readonly favicon: string;
  readonly icon192: string;
  readonly icon512: string;
  readonly ogImage: string;
}

export interface BrandConfig {
  readonly name: "TELLURIVIA";
  readonly fullName: string;
  readonly descriptor: string;
  readonly pronunciation: string;
  readonly tagline: string;
  readonly supportingStatement: string;
  readonly shortDescription: string;
  readonly packageId: "tellurivia";
  readonly repository: string;
  readonly storagePrefix: string;
  readonly exportFilePrefix: string;
  readonly assets: BrandAssets;
  readonly candidateDomains: readonly string[];
}

export const brand: BrandConfig = {
  name: "TELLURIVIA",
  fullName: "TELLURIVIA — Global Systems Intelligence Observatory",
  descriptor: "Global Systems Intelligence Observatory",
  pronunciation: "Teh-loo-ri-vee-ah",
  tagline: "See the world as a system.",
  supportingStatement: "Explore the interconnected systems shaping contemporary civilization.",
  shortDescription:
    "An interactive global intelligence observatory for understanding the relationships, structures and forces shaping our interconnected world.",
  packageId: "tellurivia",
  repository: "https://github.com/tech-adnan/tellurivia-global-intelligence-observatory",
  storagePrefix: "tellurivia",
  exportFilePrefix: "tellurivia",
  assets: {
    logoPrimary: "/brand/tellurivia-logo-transparent.png",
    logoDark: "/brand/tellurivia-logo-transparent.png",
    logoLight: "/brand/tellurivia-logo-light.png",
    symbol: "/brand/tellurivia-symbol.png",
    favicon: "/favicon.ico",
    icon192: "/brand/tellurivia-icon-192.png",
    icon512: "/brand/tellurivia-icon-512.png",
    ogImage: "/brand/tellurivia-og-image.png",
  },
  // Candidates only — ownership/availability NOT confirmed (Directive §41.8).
  candidateDomains: ["tellurivia.com", "tellurivia.org", "tellurivia.io"],
};

/**
 * Canonical site URL. Configured through NEXT_PUBLIC_TELLURIVIA_SITE_URL at build time.
 * When unset (local development, previews) we fall back to localhost and omit canonical
 * links so that no unverified domain is ever assumed.
 */
export function getSiteUrl(): URL | null {
  const raw = process.env.NEXT_PUBLIC_TELLURIVIA_SITE_URL?.trim();
  if (!raw) return null;
  try {
    const url = new URL(raw);
    if (url.protocol !== "https:" && url.protocol !== "http:") return null;
    return url;
  } catch {
    return null;
  }
}

export const releaseChannel = process.env.NEXT_PUBLIC_TELLURIVIA_RELEASE_CHANNEL?.trim() || "local";

export function pageTitle(title?: string): string {
  return title ? `${title} · ${brand.name}` : brand.fullName;
}
