"use client";
/**
 * Browser-side artifact loaders (static data endpoints under /data). Requests are cached in
 * memory, deduplicated, abortable and schema-validated. Failures surface as typed errors so
 * views can render retry states rather than empty charts.
 */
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
import type { Topology } from "topojson-specification";

const inflight = new Map<string, Promise<unknown>>();

export class DataLoadError extends Error {
  constructor(public readonly url: string, message: string) {
    super(message);
  }
}

async function getJson<T>(url: string, parse: (x: unknown) => T, signal?: AbortSignal): Promise<T> {
  const key = url;
  if (!inflight.has(key)) {
    const p = fetch(url, { cache: "force-cache" })
      .then(async (r) => {
        if (!r.ok) throw new DataLoadError(url, `Request failed (${r.status})`);
        return parse(await r.json());
      })
      .catch((e) => {
        inflight.delete(key);
        throw e instanceof DataLoadError ? e : new DataLoadError(url, e instanceof Error ? e.message : String(e));
      });
    inflight.set(key, p);
  }
  const p = inflight.get(key) as Promise<T>;
  if (!signal) return p;
  return new Promise<T>((resolve, reject) => {
    if (signal.aborted) return reject(new DOMException("Aborted", "AbortError"));
    const onAbort = () => reject(new DOMException("Aborted", "AbortError"));
    signal.addEventListener("abort", onAbort, { once: true });
    p.then(resolve, reject).finally(() => signal.removeEventListener("abort", onAbort));
  });
}

export const loadCatalog = (signal?: AbortSignal): Promise<Catalog> => getJson("/data/catalog.json", (x) => CatalogSchema.parse(x), signal);
export const loadEntities = (signal?: AbortSignal): Promise<Entity[]> => getJson("/data/entities.json", (x) => (x as { entities: Entity[] }).entities, signal);
export const loadIndicator = (id: string, signal?: AbortSignal): Promise<IndicatorSeriesArtifact> =>
  getJson(`/data/indicators/${encodeURIComponent(id)}.json`, (x) => IndicatorSeriesArtifactSchema.parse(x), signal);
export const loadCountry = (id: string, signal?: AbortSignal): Promise<CountryArtifact> =>
  getJson(`/data/countries/${encodeURIComponent(id)}.json`, (x) => CountryArtifactSchema.parse(x), signal);
export const loadInstitutions = (signal?: AbortSignal): Promise<{ institutions: Institution[]; memberships: Membership[] }> =>
  getJson("/data/institutions.json", (x) => x as { institutions: Institution[]; memberships: Membership[] }, signal);
export const loadTradeFlows = (signal?: AbortSignal): Promise<TradeFlowsArtifact> => getJson("/data/trade/flows.json", (x) => TradeFlowsArtifactSchema.parse(x), signal);
export const loadTopology = (res: "50m" | "110m", signal?: AbortSignal): Promise<Topology> =>
  getJson(`/data/geo/countries-${res}.json`, (x) => x as Topology, signal);

export function isAbort(e: unknown) {
  return e instanceof DOMException && e.name === "AbortError";
}
