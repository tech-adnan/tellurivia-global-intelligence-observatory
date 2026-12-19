/**
 * Build-time data repository (server components only). Reads the versioned artifacts in
 * public/data during static generation. Never import this from client components.
 */
import { readFileSync, existsSync } from "node:fs";
import path from "node:path";
import {
  CatalogSchema,
  CountryArtifactSchema,
  IndicatorSeriesArtifactSchema,
  TradeFlowsArtifactSchema,
  type TradeFlowsArtifact,
  type Catalog,
  type CountryArtifact,
  type Entity,
  type IndicatorSeriesArtifact,
  type Institution,
  type Membership,
} from "./schemas";

const DATA = path.join(process.cwd(), "public/data");
const cache = new Map<string, unknown>();

function load<T>(key: string, fn: () => T): T {
  if (!cache.has(key)) cache.set(key, fn());
  return cache.get(key) as T;
}

const readJson = (rel: string) => JSON.parse(readFileSync(path.join(DATA, rel), "utf8"));

export function getCatalog(): Catalog {
  return load("catalog", () => CatalogSchema.parse(readJson("catalog.json")));
}

export function getEntities(): Entity[] {
  return load("entities", () => (readJson("entities.json") as { entities: Entity[] }).entities);
}

export function getEntity(id: string): Entity | undefined {
  return getEntities().find((e) => e.id === id);
}

/** Entities that have a profile page: every non-aggregate entity in the registry. */
export function getProfileEntities(): Entity[] {
  return getEntities().filter((e) => e.kind !== "aggregate");
}

export function getCountryArtifact(id: string): CountryArtifact | null {
  return load(`country:${id}`, () => {
    const rel = `countries/${id}.json`;
    return existsSync(path.join(DATA, rel)) ? CountryArtifactSchema.parse(readJson(rel)) : null;
  });
}

export function getIndicatorArtifact(id: string): IndicatorSeriesArtifact | null {
  return load(`ind:${id}`, () => {
    const rel = `indicators/${id}.json`;
    return existsSync(path.join(DATA, rel)) ? IndicatorSeriesArtifactSchema.parse(readJson(rel)) : null;
  });
}

export function getInstitutions(): { institutions: Institution[]; memberships: Membership[] } {
  return load("inst", () => readJson("institutions.json"));
}

export function getIndicatorMeta(id: string) {
  return getCatalog().indicators.find((i) => i.id === id);
}

/** Published bilateral trade extract, or null when this release publishes none. */
export function getTradeFlows(): TradeFlowsArtifact | null {
  return load("trade", () => (existsSync(path.join(DATA, "trade/flows.json")) ? TradeFlowsArtifactSchema.parse(readJson("trade/flows.json")) : null));
}
