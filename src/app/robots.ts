import type { MetadataRoute } from "next";
import { getSiteUrl } from "@/config/brand";

export const dynamic = "force-static";

export default function robots(): MetadataRoute.Robots {
  const site = getSiteUrl();
  if (!site) return { rules: [{ userAgent: "*", disallow: "/" }] }; // previews without a confirmed domain stay unindexed
  return { rules: [{ userAgent: "*", allow: "/", disallow: ["/data/"] }], sitemap: new URL("/sitemap.xml", site).toString() };
}
