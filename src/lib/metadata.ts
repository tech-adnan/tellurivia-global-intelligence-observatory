import type { Metadata } from "next";
import { brand, getSiteUrl, pageTitle } from "@/config/brand";

/** Builds per-page metadata. Canonical/OG URLs are only emitted when a site URL is configured. */
export function buildMetadata({ title, description, path }: { title?: string; description?: string; path: string }): Metadata {
  const site = getSiteUrl();
  const desc = description ?? brand.shortDescription;
  return {
    title: pageTitle(title),
    description: desc,
    alternates: site ? { canonical: new URL(path, site).toString() } : undefined,
    openGraph: {
      title: pageTitle(title),
      description: desc,
      siteName: brand.name,
      type: "website",
      url: site ? new URL(path, site).toString() : undefined,
      images: [{ url: brand.assets.ogImage, width: 1200, height: 630, alt: `${brand.name} — ${brand.tagline}` }],
    },
    twitter: { card: "summary_large_image", title: pageTitle(title), description: desc, images: [brand.assets.ogImage] },
  };
}
