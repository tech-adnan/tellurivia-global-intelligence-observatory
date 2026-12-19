import type { MetadataRoute } from "next";
import { getSiteUrl } from "@/config/brand";
import { getProfileEntities } from "@/lib/data/server";
import { DOMAINS } from "@/lib/data/indicator-registry";
import { JOURNEYS } from "@/content/journeys";
import { INSIGHTS } from "@/content/insights";

export const dynamic = "force-static";

/** Canonical routes only — query-string permutations are never listed (Directive §34). */
export default function sitemap(): MetadataRoute.Sitemap {
  const site = getSiteUrl();
  const base = site?.toString().replace(/\/$/, "") ?? "http://localhost:3000";
  const paths = [
    "/", "/explore/", "/countries/", "/compare/", "/systems/", "/relationships/", "/timeline/", "/scenarios/", "/journeys/", "/insights/", "/data/", "/methodology/", "/about/", "/privacy/", "/terms/",
    ...DOMAINS.map((d) => `/systems/${d.id}/`),
    ...JOURNEYS.map((j) => `/journeys/${j.slug}/`),
    ...INSIGHTS.map((i) => `/insights/${i.slug}/`),
    ...getProfileEntities().map((e) => `/countries/${e.id}/`),
  ];
  return paths.map((p) => ({ url: `${base}${p}` }));
}
