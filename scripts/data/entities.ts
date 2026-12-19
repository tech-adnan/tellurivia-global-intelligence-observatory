/**
 * Builds the canonical entity registry from pinned registries (world-countries, Natural Earth via
 * world-atlas). Joins are performed on ISO codes only — never on display names — except for the
 * explicit, documented Natural Earth feature table below for features that carry no ISO id.
 */
import countries from "world-countries";
import type { Topology, GeometryCollection } from "topojson-specification";
import { createRequire } from "node:module";
import type { Entity } from "../../src/lib/data/schemas";

const require = createRequire(import.meta.url);
type CountriesTopology = Topology<{ countries: GeometryCollection<{ name: string }> }>;
const topology = require("world-atlas/countries-50m.json") as CountriesTopology;
export const topology110m = require("world-atlas/countries-110m.json") as CountriesTopology;

/** Entities whose international status is contested. Neutral wording; presence ≠ position. */
const CONTESTED: Record<string, string> = {
  UNK: "Kosovo's status is contested: recognised by many but not all UN member states. Shown separately because sources report it separately; it has no ISO 3166-1 code (user-assigned XKX is used by some agencies).",
  TWN: "Taiwan's political status is contested. Shown separately because statistical sources report it separately.",
  ESH: "Western Sahara is a disputed non-self-governing territory. Boundary depiction follows Natural Earth and implies no position.",
  PSE: "Palestine is a UN non-member observer state; its status and boundaries are contested. Boundary depiction follows Natural Earth and implies no position.",
};

/** Natural Earth features without an ISO numeric id, mapped explicitly (documented in docs/data/boundaries.md). */
const NE_NAME_TO_ENTITY: Record<string, string | null> = {
  Kosovo: "xkx",
  Somaliland: null, // de facto administered area; data sources report it within Somalia
  "N. Cyprus": null, // data sources report it within Cyprus
  "Siachen Glacier": null, // disputed area; no data entity
  "Indian Ocean Ter.": null, // Australian external territories; no separate data series
};

/** OWID non-ISO codes that map to a canonical entity. */
export const OWID_CODE_MAP: Record<string, string> = { OWID_KOS: "xkx", OWID_WRL: "agg-world" };
/** World Bank aggregate codes that map to a canonical entity. */
export const WB_CODE_MAP: Record<string, string> = { WLD: "agg-world", XKX: "xkx" };

export interface EntityBuild {
  entities: Entity[];
  byIso3: Map<string, Entity>;
  unmappedGeo: { featureId: string | null; name: string; reason: string }[];
}

export function buildEntities(): EntityBuild {
  const geoms = topology.objects.countries.geometries;
  const geoIdsByNumeric = new Map<string, string[]>();
  for (const g of geoms) {
    if (g.id != null) {
      const id = String(g.id);
      geoIdsByNumeric.set(id, [...(geoIdsByNumeric.get(id) ?? []), id]);
    }
  }

  const entities: Entity[] = countries.map((c) => {
    const isKosovo = c.cca3 === "UNK";
    const id = isKosovo ? "xkx" : c.cca3.toLowerCase();
    const contested = CONTESTED[c.cca3];
    const kind: Entity["kind"] = contested ? "disputed" : c.independent ? "country" : "territory";
    const notes: string[] = [];
    if (contested) notes.push(contested);
    if (!c.independent && !contested) notes.push("Non-sovereign territory; data availability is often limited.");
    const geoFeatureIds = isKosovo ? ["ne:Kosovo"] : c.ccn3 && geoIdsByNumeric.has(c.ccn3) ? [c.ccn3] : [];
    if (!geoFeatureIds.length) notes.push("No separate polygon in the Natural Earth 1:50m boundary set; select via search.");
    return {
      id,
      iso3: isKosovo ? null : c.cca3,
      iso2: isKosovo ? null : c.cca2,
      isoNumeric: isKosovo ? null : c.ccn3 || null,
      name: c.name.common,
      officialName: c.name.official ?? null,
      aliases: Array.from(new Set([c.name.official, ...(c.altSpellings ?? [])].filter((a): a is string => !!a && a.length > 2))).slice(0, 8),
      kind,
      region: c.region || null,
      subregion: c.subregion || null,
      unMember: !!c.unMember,
      anchor: c.latlng?.length === 2 ? [round(c.latlng[1]), round(c.latlng[0])] : null,
      areaKm2: typeof c.area === "number" && c.area >= 0 ? c.area : null,
      geoFeatureIds,
      notes,
    } satisfies Entity;
  });

  entities.push({
    id: "agg-world",
    iso3: null,
    iso2: null,
    isoNumeric: null,
    name: "World",
    officialName: null,
    aliases: [],
    kind: "aggregate",
    region: null,
    subregion: null,
    unMember: false,
    anchor: null,
    areaKm2: null,
    geoFeatureIds: [],
    notes: ["Global aggregate as computed by each source; not the sum of countries shown in TELLURIVIA."],
  });

  const byIso3 = new Map<string, Entity>();
  for (const e of entities) if (e.iso3) byIso3.set(e.iso3, e);

  const unmappedGeo = geoms
    .filter((g) => g.id == null)
    .map((g) => {
      const name = nameOf(g);
      return { featureId: null, name, reason: NE_NAME_TO_ENTITY[name] ? "mapped explicitly" : "no data entity (see boundaries.md)" };
    });

  return { entities: entities.sort((a, b) => a.name.localeCompare(b.name)), byIso3, unmappedGeo };
}

/** Annotates the topology with canonical entity ids and returns it for publication. */
export function buildBoundaryTopology(entities: Entity[], source: CountriesTopology = topology) {
  const byGeo = new Map<string, string>();
  for (const e of entities) for (const g of e.geoFeatureIds) byGeo.set(g, e.id);
  const t = structuredClone(source);
  for (const g of t.objects.countries.geometries) {
    const name = nameOf(g);
    const key = g.id != null ? String(g.id) : `ne:${name}`;
    const entityId = byGeo.get(key) ?? (g.id == null ? NE_NAME_TO_ENTITY[name] ?? null : null);
    (g as { properties: unknown }).properties = { name, entity: entityId };
  }
  return t;
}

const nameOf = (g: { properties?: unknown }) => ((g.properties as { name?: string } | undefined)?.name ?? "");
const round = (n: number) => Math.round(n * 1000) / 1000;
