/**
 * `pnpm data:validate` — re-validates every published artifact against the data contracts and
 * the release manifest. Exits non-zero on any critical integrity violation (used in CI).
 */
import { readFile, readdir } from "node:fs/promises";
import path from "node:path";
import { INDICATORS } from "../../src/lib/data/indicator-registry";
import { CatalogSchema, CountryArtifactSchema, EntitySchema, IndicatorSeriesArtifactSchema, ReleaseSchema } from "../../src/lib/data/schemas";
import { PUBLIC_DATA, sha256 } from "./lib";

const errors: string[] = [];
const fail = (m: string) => errors.push(m);

async function main() {
  const release = ReleaseSchema.parse(JSON.parse(await readFile(path.join(PUBLIC_DATA, "release.json"), "utf8")));
  const catalog = CatalogSchema.parse(JSON.parse(await readFile(path.join(PUBLIC_DATA, "catalog.json"), "utf8")));
  const { entities } = JSON.parse(await readFile(path.join(PUBLIC_DATA, "entities.json"), "utf8")) as { entities: unknown[] };
  const ids = new Set<string>();
  for (const e of entities) {
    const parsed = EntitySchema.parse(e);
    if (ids.has(parsed.id)) fail(`duplicate entity id ${parsed.id}`);
    ids.add(parsed.id);
  }

  for (const [file, sum] of Object.entries(release.checksums)) {
    const body = await readFile(path.join(PUBLIC_DATA, file), "utf8");
    if (sha256(body) !== sum) fail(`checksum mismatch: ${file}`);
  }
  if (catalog.release.releaseId !== release.releaseId) fail("catalog/release id mismatch");

  const registered = new Set(INDICATORS.map((d) => d.id));
  for (const ind of catalog.indicators) {
    if (!registered.has(ind.id)) fail(`catalog indicator not in registry: ${ind.id}`);
    if (!ind.available) continue;
    const art = IndicatorSeriesArtifactSchema.parse(JSON.parse(await readFile(path.join(PUBLIC_DATA, "indicators", `${ind.id}.json`), "utf8")));
    if (art.releaseId !== release.releaseId) fail(`${ind.id}: stale releaseId`);
    let obs = 0;
    for (const [ent, arr] of Object.entries(art.series)) {
      if (!ids.has(ent)) fail(`${ind.id}: unknown entity ${ent}`);
      if (arr.length !== art.years.length) fail(`${ind.id}/${ent}: misaligned series`);
      for (const v of arr) {
        if (v === null) continue;
        obs++;
        if (!Number.isFinite(v)) fail(`${ind.id}/${ent}: non-finite value`);
        if (ind.validRange && (v < ind.validRange[0] || v > ind.validRange[1])) fail(`${ind.id}/${ent}: out of range ${v}`);
      }
    }
    if (obs !== ind.coverage.observations) fail(`${ind.id}: coverage count mismatch (${obs} vs ${ind.coverage.observations})`);
  }

  const countryFiles = await readdir(path.join(PUBLIC_DATA, "countries"));
  for (const f of countryFiles) {
    const art = CountryArtifactSchema.parse(JSON.parse(await readFile(path.join(PUBLIC_DATA, "countries", f), "utf8")));
    if (`${art.entityId}.json` !== f) fail(`country file name mismatch ${f}`);
    if (!ids.has(art.entityId)) fail(`country artifact for unknown entity ${art.entityId}`);
  }

  if (errors.length) {
    console.error(`✗ ${errors.length} integrity violation(s):\n` + errors.slice(0, 50).join("\n"));
    process.exit(1);
  }
  console.log(`✓ Release ${release.releaseId} valid: ${catalog.indicators.filter((i) => i.available).length} indicator artifacts, ${countryFiles.length} country artifacts, ${ids.size} entities.`);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
