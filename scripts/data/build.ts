/**
 * `pnpm data:build` — normalise raw snapshots into versioned, validated public artifacts.
 *
 * Pipeline: raw immutable snapshots → normalisation + validation → versioned artifacts
 * (public/data). Builds into a staging directory and only replaces public/data when every
 * artifact passes schema validation, so a failed build never overwrites last-known-good data.
 */
import { readFile, rm, rename } from "node:fs/promises";
import path from "node:path";
import { INDICATORS, type IndicatorDef } from "../../src/lib/data/indicator-registry";

/** Bump when normalisation or derivation logic changes in a way that alters published values. */
export const PIPELINE_VERSION = "1.2.2";
import {
  CatalogSchema,
  CountryArtifactSchema,
  EntitySchema,
  IndicatorSeriesArtifactSchema,
  InstitutionSchema,
  MembershipSchema,
  SCHEMA_VERSION,
  TradeFlowsArtifactSchema,
  type BilateralFlow,
  type CatalogIndicator,
  type Coverage,
  type Source,
} from "../../src/lib/data/schemas";
import { INSTITUTIONS, MEMBERSHIPS } from "../../src/content/institutions";
import { buildBoundaryTopology, buildEntities, OWID_CODE_MAP, topology110m, WB_CODE_MAP } from "./entities";
import { exists, parseCsv, PUBLIC_DATA, RAW_DIR, readJson, sha256, SNAPSHOT_MANIFEST, type SnapshotRecord, writeJson, YEAR_MIN, MANIFEST_DIR } from "./lib";
import { SOURCES } from "./sources";

type Reject = { sourceId: string; entity: string; year: string; field: string; value: string; reason: string };

async function main() {
  const snapshots: Record<string, SnapshotRecord> = (await exists(SNAPSHOT_MANIFEST)) ? await readJson(SNAPSHOT_MANIFEST) : {};
  const { entities, byIso3, unmappedGeo } = buildEntities();
  const entityIds = new Set(entities.map((e) => e.id));
  const rejects: Reject[] = [];
  const rejectCounts: Record<string, number> = {};
  const reject = (r: Reject) => {
    rejectCounts[r.reason] = (rejectCounts[r.reason] ?? 0) + 1;
    if (rejects.length < 2000) rejects.push(r);
  };

  /** values[indicatorId][entityId][year] */
  const values = new Map<string, Map<string, Map<number, number>>>();
  const put = (ind: string, ent: string, year: number, v: number) => {
    if (!values.has(ind)) values.set(ind, new Map());
    const byEnt = values.get(ind)!;
    if (!byEnt.has(ent)) byEnt.set(ent, new Map());
    const byYear = byEnt.get(ent)!;
    if (byYear.has(year)) throw new Error(`Duplicate observation key ${ind}/${ent}/${year}`);
    byYear.set(year, v);
  };
  const codebook = new Map<string, { description: string; source: string; unit: string }>();
  let maxYear = YEAR_MIN;

  // ── OWID snapshots ──
  for (const sourceId of ["owid-co2", "owid-energy"] as const) {
    const snap = snapshots[sourceId];
    if (snap?.status !== "ingested" || !snap.dir) {
      console.warn(`! ${sourceId}: no ingested snapshot — its indicators will be unavailable.`);
      continue;
    }
    const dir = path.join(RAW_DIR, snap.dir);
    const dataFile = snap.files.find((f) => f.name.endsWith("-data.csv"))!;
    const cbFile = snap.files.find((f) => f.name.endsWith("-codebook.csv"))!;
    const buf = await readFile(path.join(dir, dataFile.name));
    if (sha256(buf) !== dataFile.sha256) throw new Error(`Checksum mismatch for ${dataFile.name}`);
    for (const r of parseCsv(await readFile(path.join(dir, cbFile.name), "utf8"))) {
      codebook.set(`${sourceId}:${r.column}`, { description: r.description, source: r.source, unit: r.unit });
    }
    const defs = INDICATORS.filter((d) => d.sourceId === sourceId && !d.derived);
    const derived = INDICATORS.filter((d) => d.sourceId === sourceId && d.derived);
    const rows = parseCsv(buf.toString("utf8"));
    // raw store for derived computation: field -> ent -> year -> value
    const raw = new Map<string, Map<string, Map<number, number>>>();
    for (const row of rows) {
      const year = Number(row.year);
      if (!Number.isInteger(year)) {
        reject({ sourceId, entity: row.iso_code, year: row.year, field: "year", value: row.year, reason: "invalid year" });
        continue;
      }
      if (year < YEAR_MIN) continue;
      // Current OWID releases publish "World" with an empty iso_code (earlier releases used OWID_WRL).
      // The world total is the only code-less row in scope; regional/income aggregates are excluded.
      const code = row.iso_code || (row.country === "World" ? "OWID_WRL" : "");
      if (!code) continue;
      const entityId = OWID_CODE_MAP[code] ?? byIso3.get(code)?.id;
      if (!entityId) {
        reject({ sourceId, entity: code, year: row.year, field: "iso_code", value: row.country, reason: "unrecognised entity code" });
        continue;
      }
      const fields = new Set([...defs.map((d) => d.sourceField), ...derived.flatMap((d) => (d.derived!.kind === "ratio" ? [d.derived!.numerator, d.derived!.denominator] : [d.derived!.of]))]);
      for (const field of fields) {
        const s = row[field];
        if (s === undefined) throw new Error(`Field ${field} missing from ${sourceId} — schema drift`);
        if (s === "") continue; // missing stays missing
        const v = Number(s);
        if (!Number.isFinite(v)) {
          reject({ sourceId, entity: code, year: row.year, field, value: s, reason: "non-numeric value" });
          continue;
        }
        if (!raw.has(field)) raw.set(field, new Map());
        const fe = raw.get(field)!;
        if (!fe.has(entityId)) fe.set(entityId, new Map());
        fe.get(entityId)!.set(year, v);
      }
    }
    const accept = (def: IndicatorDef, ent: string, year: number, v: number) => {
      if (def.strictlyPositive && v <= 0) {
        reject({ sourceId, entity: ent, year: String(year), field: def.sourceField, value: String(v), reason: "non-positive value for a strictly positive quantity (treated as unrecorded)" });
        return;
      }
      if (def.validRange && (v < def.validRange[0] || v > def.validRange[1])) {
        reject({ sourceId, entity: ent, year: String(year), field: def.sourceField, value: String(v), reason: `outside valid range ${def.validRange.join("–")}` });
        return;
      }
      maxYear = Math.max(maxYear, year);
      put(def.id, ent, year, v);
    };
    for (const def of defs) {
      for (const [ent, years] of raw.get(def.sourceField) ?? []) for (const [y, v] of years) accept(def, ent, y, v);
    }
    for (const def of derived) {
      const d = def.derived!;
      if (d.kind === "ratio") {
        for (const [ent, years] of raw.get(d.numerator) ?? []) {
          for (const [y, num] of years) {
            const den = raw.get(d.denominator)?.get(ent)?.get(y);
            if (den === undefined || den === 0) continue; // zero/absent denominator → missing, never 0
            accept(def, ent, y, (num / den) * d.factor);
          }
        }
      } else {
        for (const [ent, years] of raw.get(d.of) ?? []) {
          for (const [y, cur] of years) {
            const prev = years.get(y - 1);
            if (prev === undefined || prev === 0 || y - 1 < YEAR_MIN) continue; // never across gaps
            accept(def, ent, y, ((cur - prev) / prev) * 100);
          }
        }
      }
    }
  }

  // ── World Bank snapshot (only when acquisition succeeded) ──
  const wbSnap = snapshots["world-bank-wdi"];
  const wbMeta = new Map<string, { sourceNote?: string; sourceOrganization?: string }>();
  if (wbSnap?.status === "ingested" && wbSnap.dir) {
    for (const f of wbSnap.files) {
      const body = await readFile(path.join(RAW_DIR, wbSnap.dir, f.name), "utf8");
      if (sha256(body) !== f.sha256) throw new Error(`Checksum mismatch for ${f.name}`);
      const json = JSON.parse(body) as { code: string; meta: { sourceNote?: string; sourceOrganization?: string } | null; observations: { countryiso3code: string; date: string; value: number | null }[] };
      const def = INDICATORS.find((d) => d.sourceId === "world-bank-wdi" && d.sourceField === json.code);
      if (!def) continue;
      if (json.meta) wbMeta.set(def.id, json.meta);
      for (const o of json.observations) {
        const entityId = WB_CODE_MAP[o.countryiso3code] ?? byIso3.get(o.countryiso3code)?.id;
        if (!entityId) {
          if (o.countryiso3code) reject({ sourceId: "world-bank-wdi", entity: o.countryiso3code, year: o.date, field: json.code, value: String(o.value), reason: "aggregate or unrecognised entity code" });
          continue;
        }
        const year = Number(o.date);
        if (!Number.isInteger(year) || year < YEAR_MIN) continue;
        if (o.value === null) continue;
        if (!Number.isFinite(o.value) || (def.validRange && (o.value < def.validRange[0] || o.value > def.validRange[1]))) {
          reject({ sourceId: "world-bank-wdi", entity: o.countryiso3code, year: o.date, field: json.code, value: String(o.value), reason: "invalid or out-of-range value" });
          continue;
        }
        maxYear = Math.max(maxYear, year);
        put(def.id, entityId, year, o.value);
      }
    }
  }

  // ── Artifacts ──
  const years = Array.from({ length: maxYear - YEAR_MIN + 1 }, (_, i) => YEAR_MIN + i);
  const staging = PUBLIC_DATA + ".staging";
  await rm(staging, { recursive: true, force: true });
  // The release id covers both the input snapshots and the transformation rules (pipeline version
  // + indicator registry), so changing either produces a new id and invalidates cached artifacts.
  const snapshotChecksum = sha256(JSON.stringify({ pipeline: PIPELINE_VERSION, publishComtrade: process.env.TELLURIVIA_PUBLISH_COMTRADE === "1", registry: INDICATORS, institutions: [INSTITUTIONS, MEMBERSHIPS], inputs: Object.values(snapshots).flatMap((s) => s.files.map((f) => f.sha256)) }));
  const builtAt = new Date().toISOString();
  const releaseId = `${builtAt.slice(0, 10)}.${snapshotChecksum.slice(0, 8)}`;
  const checksums: Record<string, string> = {};
  let observations = 0;
  const countriesWithData = new Set<string>();
  const countryValues = new Map<string, Record<string, (number | null)[]>>();

  const catalogIndicators: CatalogIndicator[] = [];
  for (const def of INDICATORS) {
    const byEnt = values.get(def.id) ?? new Map();
    const series: Record<string, (number | null)[]> = {};
    const countriesByYear: Record<string, number> = {};
    let obs = 0;
    let first: number | null = null;
    let last: number | null = null;
    let countryCount = 0;
    for (const [ent, ys] of byEnt) {
      const arr = years.map((y) => (ys.has(y) ? roundTo(ys.get(y)!, 6) : null));
      if (arr.every((v) => v === null)) continue;
      series[ent] = arr;
      const isCountry = ent !== "agg-world";
      if (isCountry) {
        countryCount++;
        countriesWithData.add(ent);
      }
      arr.forEach((v, i) => {
        if (v === null) return;
        obs++;
        first = first === null ? years[i] : Math.min(first, years[i]);
        last = last === null ? years[i] : Math.max(last, years[i]);
        if (isCountry) countriesByYear[years[i]] = (countriesByYear[years[i]] ?? 0) + 1;
      });
      if (!countryValues.has(ent)) countryValues.set(ent, {});
      countryValues.get(ent)![def.id] = arr;
    }
    observations += obs;
    const available = obs > 0;
    if (available) {
      const artifact = IndicatorSeriesArtifactSchema.parse({ schemaVersion: SCHEMA_VERSION, releaseId, indicatorId: def.id, years, series });
      checksums[`indicators/${def.id}.json`] = await writeJson(path.join(staging, "indicators", `${def.id}.json`), artifact);
    }
    const cb = codebook.get(`${def.sourceId}:${def.sourceField}`);
    const wm = wbMeta.get(def.id);
    const coverage: Coverage = { entities: Object.keys(series).length, countries: countryCount, observations: obs, firstYear: first, lastYear: last, countriesByYear };
    catalogIndicators.push({
      id: def.id,
      name: def.name,
      shortName: def.shortName,
      domain: def.domain,
      definition: def.definition,
      sourceDefinition: cb?.description ?? wm?.sourceNote ?? null,
      unit: def.unit,
      unitShort: def.unitShort,
      precision: def.precision,
      scale: def.scale,
      palette: def.palette,
      divergingMidpoint: def.divergingMidpoint ?? null,
      sourceId: def.sourceId,
      sourceField: def.sourceField,
      sourceCitation: cb?.source ?? (wm?.sourceOrganization ? `World Bank WDI; ${wm.sourceOrganization}` : SOURCES.find((s) => s.id === def.sourceId)!.attribution),
      transformation: def.derived
        ? def.derived.kind === "ratio"
          ? `Derived: ${def.derived.numerator} ÷ ${def.derived.denominator} (same entity, same year). Missing or zero denominators yield no value.`
          : `Derived: year-on-year % change of ${def.derived.of}, only where both consecutive years are present.`
        : "None beyond unit-preserving parsing; values stored as published (rounded to 6 significant decimals).",
      validRange: def.validRange ?? null,
      statusRules: def.statusRules ?? [],
      comparability: def.comparability ?? [],
      limitations: def.limitations ?? [],
      perCapitaOf: def.perCapitaOf ?? null,
      featured: !!def.featured,
      available,
      coverage,
    });
  }

  for (const [ent, inds] of countryValues) {
    const art = CountryArtifactSchema.parse({ schemaVersion: SCHEMA_VERSION, releaseId, entityId: ent, years, indicators: inds });
    checksums[`countries/${ent}.json`] = await writeJson(path.join(staging, "countries", `${ent}.json`), art);
  }

  for (const e of entities) EntitySchema.parse(e);
  checksums["entities.json"] = await writeJson(path.join(staging, "entities.json"), { schemaVersion: SCHEMA_VERSION, releaseId, entities });
  checksums["geo/countries-50m.json"] = await writeJson(path.join(staging, "geo", "countries-50m.json"), buildBoundaryTopology(entities));
  checksums["geo/countries-110m.json"] = await writeJson(path.join(staging, "geo", "countries-110m.json"), buildBoundaryTopology(entities, topology110m));

  for (const i of INSTITUTIONS) InstitutionSchema.parse(i);
  for (const mm of MEMBERSHIPS) {
    MembershipSchema.parse(mm);
    if (!entityIds.has(mm.entityId)) throw new Error(`Membership references unknown entity ${mm.entityId}`);
  }

  // ── UN Comtrade bilateral flows ──
  // Published only when TELLURIVIA_PUBLISH_COMTRADE=1, i.e. after the product owner has accepted the
  // redistribution basis (see docs/data/sources.md). Otherwise flows are parsed and counted, not written.
  const publishComtrade = process.env.TELLURIVIA_PUBLISH_COMTRADE === "1";
  const ctSnap = snapshots["un-comtrade"];
  let comtradeNote: string | null = null;
  let bilateralFlows = 0;
  if (ctSnap?.status === "ingested" && ctSnap.dir) {
    const flows: BilateralFlow[] = [];
    const totals: Record<string, { export: number | null; import: number | null }> = {};
    const reporters = new Set<string>();
    let period = 0;
    for (const f of ctSnap.files) {
      const body = await readFile(path.join(RAW_DIR, ctSnap.dir, f.name));
      if (sha256(body) !== f.sha256) throw new Error(`Checksum mismatch for ${f.name}`);
      const json = JSON.parse(body.toString("utf8")) as { error?: string; data?: Record<string, unknown>[] };
      if (json.error) throw new Error(`Comtrade error payload in ${f.name}: ${json.error}`);
      for (const r of json.data ?? []) {
        // Keep only the plain total-trade view: commodity TOTAL, no second partner, all customs procedures and modes.
        if (r.cmdCode !== "TOTAL" || r.partner2Code !== 0 || r.customsCode !== "C00" || r.motCode !== 0) continue;
        const reporter = byIso3.get(String(r.reporterISO))?.id;
        if (!reporter) {
          reject({ sourceId: "un-comtrade", entity: String(r.reporterISO), year: String(r.refYear), field: "reporterISO", value: String(r.reporterDesc), reason: "unrecognised reporter" });
          continue;
        }
        const direction = r.flowCode === "X" ? "export" : r.flowCode === "M" ? "import" : null;
        if (!direction) continue; // re-exports/re-imports are out of scope
        const value = typeof r.primaryValue === "number" && Number.isFinite(r.primaryValue) && r.primaryValue >= 0 ? roundTo(r.primaryValue, 0) : null;
        period = Number(r.refYear);
        reporters.add(reporter);
        if (r.partnerCode === 0) {
          totals[reporter] ??= { export: null, import: null };
          totals[reporter][direction] = value;
          continue;
        }
        const partner = byIso3.get(String(r.partnerISO))?.id;
        if (!partner) {
          reject({ sourceId: "un-comtrade", entity: String(r.partnerISO), year: String(r.refYear), field: "partnerISO", value: String(r.partnerDesc), reason: "partner is an area/aggregate or unrecognised (e.g. 'Areas, nes')" });
          continue;
        }
        if (partner === reporter) {
          reject({ sourceId: "un-comtrade", entity: String(r.partnerISO), year: String(r.refYear), field: "partnerISO", value: String(r.partnerDesc), reason: "partner equals reporter (own goods returned); not a bilateral flow" });
          continue;
        }
        flows.push({
          reporter,
          partner,
          direction,
          period,
          classification: String(r.classificationCode ?? "HS"),
          commodityCode: "TOTAL",
          value,
          currency: "USD",
          valuation: direction === "export" ? (r.fobvalue != null ? "FOB" : "unknown") : r.cifvalue != null ? "CIF" : "unknown",
          sourceId: "un-comtrade",
          // Values are the reporter's declared trade values. Comtrade's legacy estimation flags (2/4/6)
          // concern quantity / net weight only, and `isReported=false` marks UNSD's TOTAL aggregation of
          // reported commodity lines — neither means the value itself was estimated.
          status: "observed",
        });
      }
    }
    flows.sort((a, b) => a.reporter.localeCompare(b.reporter) || a.direction.localeCompare(b.direction) || (b.value ?? -1) - (a.value ?? -1));
    if (publishComtrade) {
      const artifact = TradeFlowsArtifactSchema.parse({ schemaVersion: SCHEMA_VERSION, releaseId, period, classification: "HS", attribution: "Source: UN Comtrade", reporters: [...reporters].sort(), totals, flows });
      checksums["trade/flows.json"] = await writeJson(path.join(staging, "trade", "flows.json"), artifact);
      bilateralFlows = flows.length;
    } else {
      comtradeNote = `Acquired ${flows.length} reporter-partner records for ${reporters.size} reporters (${period}); not published in this release pending confirmation of UN Comtrade redistribution terms.`;
    }
  }

  const sources: Source[] = SOURCES.map((s) => {
    const snap = snapshots[s.id];
    const pinned = s.id === "natural-earth" || s.id === "mledoze-countries" || s.id === "tellurivia-editorial";
    return {
      id: s.id,
      organization: s.organization,
      dataset: s.dataset,
      url: s.url,
      license: s.license,
      licenseUrl: s.licenseUrl,
      attribution: s.attribution,
      accessMethod: s.accessMethod,
      updateFrequency: s.updateFrequency,
      acquisition: pinned
        ? { status: "ingested", retrievedAt: builtAt, checksumSha256: null, snapshotUrl: null, detail: "Pinned package or in-repository register; version fixed by lockfile/commit." }
        : {
            status: snap?.status ?? "not-attempted",
            retrievedAt: snap?.retrievedAt ?? null,
            checksumSha256: snap?.files?.[0]?.sha256 ?? null,
            snapshotUrl: snap?.files?.[0]?.url ?? null,
            detail: (s.id === "un-comtrade" && comtradeNote ? `${snap?.detail ?? ""} ${comtradeNote}`.trim() : snap?.detail) ?? "No acquisition attempted yet. Run `pnpm data:fetch`.",
          },
    };
  });

  const release = {
    schemaVersion: SCHEMA_VERSION,
    releaseId,
    builtAt,
    yearRange: [YEAR_MIN, maxYear] as [number, number],
    counts: {
      indicatorsRegistered: INDICATORS.length,
      indicatorsAvailable: catalogIndicators.filter((c) => c.available).length,
      entities: entities.length,
      countriesWithData: countriesWithData.size,
      observations,
      rejectedRows: Object.values(rejectCounts).reduce((a, b) => a + b, 0),
      bilateralFlows,
      memberships: MEMBERSHIPS.length,
    },
    checksums: {},
  };
  const catalog = CatalogSchema.parse({ release, sources, indicators: catalogIndicators });
  checksums["catalog.json"] = await writeJson(path.join(staging, "catalog.json"), catalog);
  await writeJson(path.join(staging, "release.json"), { ...release, checksums }, true);
  await writeJson(path.join(staging, "institutions.json"), { schemaVersion: SCHEMA_VERSION, releaseId, institutions: INSTITUTIONS, memberships: MEMBERSHIPS });

  await writeJson(path.join(MANIFEST_DIR, "rejected-rows.json"), { releaseId, counts: rejectCounts, sample: rejects.slice(0, 300) }, true);
  await writeJson(path.join(MANIFEST_DIR, "release-history.json"), await appendHistory(release), true);
  await writeJson(path.join(MANIFEST_DIR, "boundary-unmapped.json"), unmappedGeo, true);

  // Atomic-ish swap: only after every artifact validated.
  await rm(PUBLIC_DATA + ".previous", { recursive: true, force: true });
  if (await exists(PUBLIC_DATA)) await rename(PUBLIC_DATA, PUBLIC_DATA + ".previous");
  await rename(staging, PUBLIC_DATA);
  await rm(PUBLIC_DATA + ".previous", { recursive: true, force: true });

  console.log(`Release ${releaseId}: ${release.counts.indicatorsAvailable}/${release.counts.indicatorsRegistered} indicators available, ${countriesWithData.size} entities with data, ${observations} observations, ${release.counts.rejectedRows} rejected rows.`);
  console.log("Rejections:", rejectCounts);
}

async function appendHistory(release: { releaseId: string; builtAt: string; counts: unknown }) {
  const p = path.join(MANIFEST_DIR, "release-history.json");
  const prev: { releaseId: string }[] = (await exists(p)) ? await readJson(p) : [];
  return [...prev.filter((r) => r.releaseId !== release.releaseId), { releaseId: release.releaseId, builtAt: release.builtAt, counts: release.counts }];
}

const roundTo = (v: number, d: number) => Number(v.toFixed(d));

main().catch((e) => {
  console.error("✗ Build failed — public/data left untouched (last-known-good).", e);
  process.exit(1);
});
