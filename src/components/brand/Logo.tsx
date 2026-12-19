import { brand } from "@/config/brand";

/**
 * Supplied TELLURIVIA lockup (raster, 1200×238 derived from the 2172×724 master; aspect preserved).
 * The link around it carries the accessible name, so the image itself uses empty alt to avoid
 * redundant announcements (Directive §41.6).
 */
export function Logo({ height = 28, variant = "dark", decorative = true }: { height?: number; variant?: "dark" | "light"; decorative?: boolean }) {
  const src = variant === "light" ? brand.assets.logoLight : brand.assets.logoDark;
  const width = Math.round(height * (1200 / 238));
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={src} width={width} height={height} alt={decorative ? "" : brand.name} style={{ height, width: "auto" }} draggable={false} />;
}

export function Symbol({ size = 24 }: { size?: number }) {
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={brand.assets.symbol} width={size} height={size} alt="" style={{ width: size, height: size }} draggable={false} />;
}
