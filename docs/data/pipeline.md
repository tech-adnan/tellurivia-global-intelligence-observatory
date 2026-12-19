# Data schema and pipeline

## Commands

```bash
pnpm data:fetch     # download snapshots → data/raw/<source>/<YYYY-MM-DD>/ + data/manifests/snapshots.json
pnpm data:build     # snapshots → public/data.staging → validate → swap into public/data
pnpm data:validate  # re-validate the published release (no network; runs in CI)
pnpm data:report    # write docs/data/coverage-report.md
pnpm data:all       # all of the above
pnpm data:fetch world-bank-wdi   # one source only (same-day downloads are reused)
TELLURIVIA_PUBLISH_COMTRADE=1 pnpm data:build   # include the Comtrade extract (after the licence decision)
```

## Stages

1. **Fetch** (`scripts/data/fetch.ts`). A probe request distinguishes "host unreachable" from HTTP errors. Each file is written once with its sha256, byte size, URL and retrieval time. If a source fails, its previous snapshot (if any) stays in use and the failure is recorded.
2. **Normalise** (`scripts/data/build.ts`).
   - Snapshot checksums are verified before parsing (tampered or truncated files abort the build).
   - CSV is parsed per RFC 4180. Years before 2000 are out of scope.
   - Entity codes map through `scripts/data/entities.ts`: ISO 3166-1 alpha-3, plus explicit mappings (`OWID_KOS`/`XKX` → `xkx`, `OWID_WRL`/`WLD` and OWID's code-less "World" row → `agg-world`). Regional and income aggregates are excluded.
   - Empty cells stay missing. Non-numeric values, unknown entities, values outside an indicator's `validRange`, and zeros for strictly positive totals (e.g. primary energy consumption) are **rejected with a reason**, not coerced.
   - Values are stored as published, rounded to 6 decimals.
3. **Derive.** Two deterministic derived indicators: GDP per capita (ratio of two OWID fields for the same entity and year; missing or zero denominators give no value) and population growth (year-on-year change only where both years exist).
4. **Bilateral trade** (UN Comtrade, HS `TOTAL`, annual). Only the plain total-trade view is kept (no second partner, all customs procedures and transport modes). Exports and imports stay separate and reporter-side; `partnerCode 0` rows become the reporter's World totals. Area/aggregate partners and reporter-as-own-partner rows are rejected with reasons. Values are marked `observed` (Comtrade's legacy estimation flags concern quantity/weight only). The extract is written to `trade/flows.json` **only** when `TELLURIVIA_PUBLISH_COMTRADE=1`; otherwise the catalog records that it was acquired but not published.
5. **Publish to staging**, then **validate** (zod schemas, entity references, coverage counts, checksums), then swap atomically into `public/data`. On failure the last-known-good release remains.

## Artifacts (`public/data`)

| File | Schema (`src/lib/data/schemas.ts`) | Contents |
|---|---|---|
| `release.json` | `ReleaseSchema` | Release id, build time, pipeline version, sha256 per artifact, counts |
| `catalog.json` | `CatalogSchema` | Sources (with acquisition status) and all 60 indicators with metadata and coverage |
| `entities.json` | `EntitySchema[]` | 251 entities: id, ISO codes, names, aliases, region, kind (country/territory/disputed/aggregate), anchor point, area, notes |
| `indicators/<id>.json` | `IndicatorSeriesArtifactSchema` | `years[]` and `series[entityId] = (number|null)[]` aligned to years |
| `countries/<id>.json` | `CountryArtifactSchema` | Same data pivoted per entity (incl. `agg-world`) |
| `geo/countries-50m.json`, `geo/countries-110m.json` | TopoJSON | Natural Earth boundaries with `properties.entity` mapped to entity ids |
| `trade/flows.json` (only when publication is enabled) | `TradeFlowsArtifactSchema` | Reporter totals and reporter–partner flows with direction, valuation (FOB/CIF), status and attribution |
| `institutions.json` | `Institution[]`, `Membership[]` | Editorial register |

Manifests in `data/manifests/`: `snapshots.json`, `rejected-rows.json`, `release-history.json`, `boundary-unmapped.json`.

## Observation status

Each indicator carries `statusRules` that classify a value as `observed`, `estimated`, `modelled` or `projected` (for example, OWID population after 2024 is a UN WPP projection; per-capita values from 2024 use projected denominators). The status is shown next to values in profiles, tooltips and exports.

## Adding an indicator

1. Add it to `src/lib/data/indicator-registry.ts` with definition, unit, precision, scale, palette, source field, comparability notes, status rules and (where applicable) `validRange` / `strictlyPositive`.
2. Run `pnpm data:build && pnpm data:validate && pnpm test`.
3. Check `docs/data/coverage-report.md` and the rejected-rows manifest.
