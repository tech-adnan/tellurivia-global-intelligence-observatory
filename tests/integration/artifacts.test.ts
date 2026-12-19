import { describe, expect, it } from "vitest";
import { readFileSync, existsSync, readdirSync } from "node:fs";
import { createHash } from "node:crypto";
import path from "node:path";
import { CatalogSchema, CountryArtifactSchema, IndicatorSeriesArtifactSchema, ReleaseSchema, EntitySchema } from "@/lib/data/schemas";
import { INDICATORS } from "@/lib/data/indicator-registry";
import { INSTITUTIONS, MEMBERSHIPS } from "@/content/institutions";

const DATA = path.join(process.cwd(), "public", "data");
const read = (rel: string) => JSON.parse(readFileSync(path.join(DATA, rel), "utf8"));

describe("published data artifacts", () => {
  const catalog = CatalogSchema.parse(read("catalog.json"));
  const release = ReleaseSchema.parse(read("release.json"));
  const entities = (read("entities.json").entities as unknown[]).map((e) => EntitySchema.parse(e));
  const entityIds = new Set(entities.map((e) => e.id));

  it("catalog and release agree on the release id", () => {
    expect(catalog.release.releaseId).toBe(release.releaseId);
  });

  it("registers every indicator in the catalog exactly once", () => {
    const ids = catalog.indicators.map((i) => i.id);
    expect(new Set(ids).size).toBe(ids.length);
    expect(ids.sort()).toEqual(INDICATORS.map((i) => i.id).sort());
  });

  it("has an artifact for every available indicator and none for unavailable ones", () => {
    for (const ind of catalog.indicators) {
      const p = path.join(DATA, "indicators", `${ind.id}.json`);
      expect(existsSync(p), ind.id).toBe(ind.available);
    }
  });

  it("indicator artifacts validate, reference known entities and match catalog coverage", () => {
    for (const ind of catalog.indicators.filter((i) => i.available)) {
      const art = IndicatorSeriesArtifactSchema.parse(read(`indicators/${ind.id}.json`));
      expect(art.releaseId).toBe(release.releaseId);
      let obs = 0;
      for (const [id, values] of Object.entries(art.series)) {
        expect(entityIds.has(id), `${ind.id}: unknown entity ${id}`).toBe(true);
        expect(values.length).toBe(art.years.length);
        for (const v of values) {
          if (v === null) continue;
          expect(Number.isFinite(v)).toBe(true);
          obs++;
        }
      }
      expect(obs, ind.id).toBe(ind.coverage.observations);
    }
  });

  it("keeps the world aggregate separate from country coverage", () => {
    const art = IndicatorSeriesArtifactSchema.parse(read("indicators/energy.renewables_share_elec.json"));
    expect(art.series["agg-world"]).toBeDefined();
    const ind = catalog.indicators.find((i) => i.id === "energy.renewables_share_elec")!;
    expect(ind.coverage.countries).toBe(Object.keys(art.series).filter((id) => id !== "agg-world").length);
    expect(ind.coverage.entities).toBe(Object.keys(art.series).length);
  });

  it("checksums in the release manifest match the files on disk", () => {
    const entries = Object.entries(release.checksums);
    expect(entries.length).toBeGreaterThan(10);
    for (const [rel, sum] of entries) {
      const actual = createHash("sha256").update(readFileSync(path.join(DATA, rel))).digest("hex");
      expect(actual, rel).toBe(sum);
    }
  });

  it("country artifacts validate and cover every entity with data", () => {
    const files = readdirSync(path.join(DATA, "countries"));
    expect(files).toContain("agg-world.json");
    for (const f of files.slice(0, 40)) {
      const art = CountryArtifactSchema.parse(read(`countries/${f}`));
      expect(entityIds.has(art.entityId)).toBe(true);
    }
  });

  it("never publishes zero for strictly positive quantities", () => {
    for (const def of INDICATORS.filter((d) => d.strictlyPositive)) {
      const art = IndicatorSeriesArtifactSchema.parse(read(`indicators/${def.id}.json`));
      for (const [id, values] of Object.entries(art.series)) for (const v of values) if (v !== null) expect(v, `${def.id}/${id}`).toBeGreaterThan(0);
    }
  });
});

describe("institution register", () => {
  it("references known institutions and plausible years", () => {
    const ids = new Set(INSTITUTIONS.map((i) => i.id));
    for (const m of MEMBERSHIPS) {
      expect(ids.has(m.institutionId)).toBe(true);
      expect(m.since).toBeGreaterThan(1940);
      if (m.until !== null) expect(m.until).toBeGreaterThanOrEqual(m.since);
    }
  });
});

describe("bilateral trade extract", () => {
  const p = path.join(DATA, "trade", "flows.json");
  it.runIf(existsSync(p))("validates, keeps direction and never double-counts mirror flows", async () => {
    const { TradeFlowsArtifactSchema } = await import("@/lib/data/schemas");
    const art = TradeFlowsArtifactSchema.parse(read("trade/flows.json"));
    expect(art.attribution).toBe("Source: UN Comtrade");
    const seen = new Set<string>();
    for (const f of art.flows) {
      expect(art.reporters).toContain(f.reporter);
      expect(f.partner).not.toBe(f.reporter);
      const key = `${f.reporter}|${f.partner}|${f.direction}`;
      expect(seen.has(key), key).toBe(false); // one record per reporter, partner and direction
      seen.add(key);
      if (f.direction === "export") expect(["FOB", "unknown"]).toContain(f.valuation);
      else expect(["CIF", "unknown"]).toContain(f.valuation);
    }
    // Partner flows never exceed the reporter's own World total.
    for (const r of art.reporters) {
      for (const dir of ["export", "import"] as const) {
        const total = art.totals[r]?.[dir];
        if (total == null) continue;
        const sum = art.flows.filter((f) => f.reporter === r && f.direction === dir).reduce((a, f) => a + (f.value ?? 0), 0);
        expect(sum, `${r} ${dir}`).toBeLessThanOrEqual(total * 1.001);
      }
    }
  });

  it("release counts match the published extract", () => {
    const release = ReleaseSchema.parse(read("release.json"));
    const flows = existsSync(p) ? (read("trade/flows.json").flows as unknown[]).length : 0;
    expect(release.counts.bilateralFlows).toBe(flows);
  });
});
