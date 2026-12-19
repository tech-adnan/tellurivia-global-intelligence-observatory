# TELLURIVIA — Implementation status

_Last updated: 2026-12-19 · Branch `release/v1.0` · Data release `2026-12-19.9dc044f9` · Not deployed_

This file is the continuation point. If work is interrupted, resume from here and the repository state; do not restart.

## Summary

v1.0 is feature-complete against directive sections 01–40 and Amendment 41 within the constraints below. All pages, the globe/map explorer, data pipeline, tests, docs and deployment guide are in the repository. Network access was granted later on 2026-12-19. **40 of 60 indicators are live.** 20 World Bank series are pending because the World Bank API returned HTTP 502 for every uncached query. **UN Comtrade 2024 flows (12 reporters, 5,224 records) are acquired** and the trade view is built and tested, but publication is switched off until the product owner decides on the redistribution basis.

## Acceptance criteria (directive §38)

| # | Criterion | Status | Evidence |
|---|---|---|---|
| 1 | Production build succeeds | **PASS** | `pnpm build` → 280 HTML files in `out/` (docs/testing/test-report.md) |
| 2 | Core routes render | **PASS** | E2E smoke: 18 routes × desktop + mobile return 200, one `h1`, no page errors |
| 3 | Verified data is traceable | **PASS** | Snapshot sha256 in `data/manifests/snapshots.json`; artifact checksums verified by integration test; source + citation per indicator in catalog and exports |
| 4 | No fabricated factual observations | **PASS** | Only ingested source values and deterministic derivations are published; pending indicators have no values; journeys/insights compute figures from the release. Scenario inputs that are illustrative are labelled illustrative |
| 5 | Globe and 2D alternative share functional state | **PASS** | Single URL state; E2E: map click with `?webgl=off` selects and updates URL; WebGL globe E2E renders |
| 6 | Country selection and search work | **PASS** | E2E: explorer search (Kenya), map click (Brazil), profile country jump |
| 7 | Indicator/year controls update actual visualisations | **PASS** | E2E: indicator + year reflected in URL and restored on reload; manual screenshots |
| 8 | Comparison supports multiple entities | **PASS** | E2E: Nordic preset (4 countries) + CSV export |
| 9 | Trade direction and coverage are correct | **PARTIAL** | With publication on: exports/imports kept separate and reporter-side, FOB/CIF labelled, World totals from source, no mirror merging, self-partner rows excluded; integration test checks one record per reporter/partner/direction and partner sums ≤ reporter total; E2E + axe pass. Not published by default (licence decision pending), and coverage is 12 reporters only |
| 10 | Historical gaps are visible | **PASS** | Line charts break at gaps; gap years listed; hatched missing fill; unit tests for `gapYears`/`contiguousRuns` |
| 11 | Scenario formulas are tested | **PASS** | `tests/unit/scenarios.test.ts`; E2E edit + reset |
| 12 | Guided journeys and catalog are usable | **PASS** | E2E smoke + catalog filter/download tests; screenshots |
| 13 | Source and methodology links exist | **PASS** | Catalog, profiles, explorer "Source and limitations", `/methodology/`; E2E checks external link `rel` |
| 14 | Mobile layout is functional | **PASS** | Mobile project E2E (menu, no overflow, all routes); screenshots |
| 15 | Keyboard alternatives exist | **PASS** | Combobox, tabs, chart keyboard readout, rankings table, 2D map; skip link E2E. Manual screen-reader test **NOT TESTED** |
| 16 | Exports contain correct metadata | **PASS** | CSV header block (product, entity, release, export time, missing-data note); E2E downloads; CSV injection unit tests |
| 17 | No critical console errors or known critical security defects | **PASS** | E2E asserts no page errors; `pnpm audit` clean; CSP check clean |
| 18 | Deployment instructions match architecture | **PASS** | `docs/deployment/hostinger.md` for static export; `.htaccess` verified to be emitted into `out/`. Live Hostinger upload **NOT TESTED** (not authorised) |
| 19 | Documentation and tests delivered | **PASS** | README, docs/, ADRs, 50 + 63 tests |
| — | Performance targets (§33) | **PARTIAL** | Landing/profiles/compare/catalog LCP < 1 s throttled, CLS < 0.1; explorer LCP 5.5 s throttled; INP not measured |
| — | Cross-browser | **PARTIAL** | Chromium tested; Firefox/Safari **NOT TESTED** |
| — | Branding audit (§41) | **PASS** | 0 matches for previous names outside the archived directive |

## Commands and latest results (2026-12-19)

```bash
pnpm install --frozen-lockfile
pnpm lint            # 0 problems
pnpm typecheck       # pass
pnpm test            # 49 passed, 1 skipped (trade test; passes with publication on)
pnpm data:validate   # pass
pnpm build           # pass, 280 HTML files
PLAYWRIGHT_CHROME=/usr/bin/google-chrome pnpm test:e2e   # 63 passed, 2 skipped (mobile-only under desktop)
pnpm audit           # no known vulnerabilities
```

## Blockers

1. **World Bank API outage** (HTTP 502 on uncached queries, 2026-12-19). Re-run `pnpm data:fetch world-bank-wdi && pnpm data:build` when it recovers; 20 series will fill in.
2. **Comtrade publication decision** — the product owner chooses whether to publish (`TELLURIVIA_PUBLISH_COMTRADE=1`). See docs/data/sources.md for the licence analysis.
3. **Deployment authorisation** — domain choice/ownership, Hostinger account access, go-ahead to upload.

## Next actions

1. When the World Bank API recovers: fetch it, review `docs/data/coverage-report.md` and rejected rows, re-run `pnpm check` and `pnpm test:e2e`, commit.
2. Improve explorer first paint (prerender panel shell, load 110m topology first).
3. Test in Firefox and Safari; manual screen-reader pass.
4. Add fixture-based tests for the World Bank and Comtrade adapters.
5. With authorisation: set `NEXT_PUBLIC_TELLURIVIA_SITE_URL`, build, upload per the deployment guide.

## Where things are

| What | Where |
|---|---|
| Directive (archived, with amendment note) | `TELLURIVIA_MASTER_DIRECTIVE.md` |
| Brand config | `src/config/brand.ts`; assets `public/brand/`, master `assets/brand/` |
| Indicator registry | `src/lib/data/indicator-registry.ts` |
| Pipeline | `scripts/data/` (`PIPELINE_VERSION` in `build.ts`) |
| Published data | `public/data/`; manifests `data/manifests/` |
| Docs | `docs/` |
| Tests | `tests/unit`, `tests/integration`, `tests/e2e` |
| CI | `.github/workflows/ci.yml` |
| Dev helpers | `scripts/dev/screenshot.mjs`, `perf.mjs`, `csp-check.mjs` |
