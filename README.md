<p align="center">
  <img src="public/brand/tellurivia-logo-transparent.png" alt="TELLURIVIA" width="420" />
</p>

<h3 align="center">See the world as a system.</h3>

<p align="center">
An interactive global intelligence observatory for understanding the relationships, structures and forces shaping our interconnected world.
</p>

---

**TELLURIVIA — Global Systems Intelligence Observatory** (pronounced *Teh-loo-ri-vee-ah*) brings verified public data on economies, trade, energy, population, technology and the environment together with geography, time and documented institutional relationships. It is an educational and analytical product: every number is traceable to a named source and year, missing observations are shown as missing, and models are labelled as illustrative.

![Explorer with the 3D globe](docs/screenshots/desktop-explorer-globe.png)

## What is in v1.0

| Area | Route | Notes |
|---|---|---|
| Landing | `/` | Live globe, domain overview, proof points computed from the data release |
| Global explorer | `/explore/` | three.js globe (three-globe) with a d3 2D map fallback, 40 live indicators, year playback, rankings, shareable URLs |
| System domains | `/systems/`, `/systems/[domain]/` | Six domains, with honest "pending acquisition" states where a source was unavailable |
| Country profiles | `/countries/`, `/countries/[iso3]/` | 250 profiles, latest observations with year and status, history charts, CSV/JSON export |
| Compare | `/compare/` | 2–4 entities, latest-available or common-year snapshot, history chart and table |
| Relationships | `/relationships/` | Curated institutional memberships (9 institutions, 130 memberships) with join years |
| Timeline | `/timeline/` | Playback over observed years with dated, sourced annotations |
| Scenario lab | `/scenarios/` | Electricity-mix carbon intensity (data-driven), trade-exposure and dependency-ratio models (illustrative inputs) |
| Journeys & insights | `/journeys/`, `/insights/` | Guided narratives whose figures are computed from the release at build time |
| Data catalog | `/data/` | All 60 registered indicators, sources, licences, coverage, transformations, CSV download |
| Methodology, about, privacy, terms | | Describe actual behaviour; no tracking, no cookies, no accounts |

Data status for this release (from `docs/data/coverage-report.md`): **40 of 60** registered indicators are published, covering 235 entities and 194,022 observations from 2000 onward. Sources: Our World in Data CO₂ and energy datasets (CC BY 4.0) and five World Bank WDI series (GDP in current US$ and PPP, GDP per capita, GDP growth, inflation; CC BY 4.0). The remaining 20 World Bank series could not be retrieved because the World Bank API was returning errors for every uncached query on 2026-12-19; they are shown as *pending acquisition*. UN Comtrade 2024 flows for 12 reporters (5,224 records) have been acquired and a trade view is built, but they are **not published** until the redistribution basis is confirmed (`TELLURIVIA_PUBLISH_COMTRADE=1`). Nothing is substituted or estimated in place of missing data.

## Quick start

Requirements: Node.js 22 LTS (see `.nvmrc`; `>=22.12` or `>=24`) and pnpm 10.

```bash
pnpm install
pnpm dev                 # http://localhost:3000
```

The committed data release in `public/data/` is enough to run and build the site; fetching is only needed to refresh data.

| Task | Command |
|---|---|
| Lint / typecheck | `pnpm lint` · `pnpm typecheck` |
| Unit + data integration tests | `pnpm test` |
| Production static build (to `out/`) | `pnpm build` |
| Serve the static build | `pnpm start:static` (http://localhost:4173) |
| End-to-end + accessibility tests | `pnpm test:e2e` (set `PLAYWRIGHT_CHROME=/path/to/chrome` if Playwright browsers cannot be downloaded) |
| Refresh data | `pnpm data:all` (fetch → build → validate → report) |
| Regenerate brand assets | `pnpm brand:assets` (requires Python 3 + Pillow) |
| Everything CI runs | `pnpm check` |

`data:fetch` uses the `NODE_USE_ENV_PROXY=1` prefix so Node honours `HTTPS_PROXY` where one is configured; on Windows, run `tsx scripts/data/fetch.ts` directly.

## Architecture at a glance

Next.js 16 App Router with `output: "export"` produces a fully static site (no server runtime), suitable for Hostinger shared hosting. A TypeScript pipeline turns immutable, checksummed source snapshots into validated JSON artifacts. Pages are prerendered from those artifacts; interactive views load them on demand in the browser.

```
sources ──fetch──▶ data/raw (sha256) ──build──▶ staging ──validate──▶ public/data ──next build──▶ out/ ──upload──▶ static host
```

See [docs/architecture.md](docs/architecture.md) and the ADRs in [docs/adr/](docs/adr/).

## Documentation

- [Architecture](docs/architecture.md) and [ADRs](docs/adr/)
- Data: [sources and licences](docs/data/sources.md) · [schema and pipeline](docs/data/pipeline.md) · [coverage report](docs/data/coverage-report.md) · [boundaries](docs/data/boundaries.md) · [institutions](docs/data/institutions.md)
- [Design system](docs/design-system.md)
- [Deployment to Hostinger](docs/deployment/hostinger.md)
- [Test report](docs/testing/test-report.md) · [Performance and accessibility findings](docs/performance-accessibility.md)
- [Release notes](docs/release-notes.md) · [Known limitations](docs/known-limitations.md)
- [Portfolio case study](docs/case-study.md)
- [Implementation status and acceptance criteria](IMPLEMENTATION_STATUS.md)
- [Master directive](TELLURIVIA_MASTER_DIRECTIVE.md)

## Brand and legal notes

The TELLURIVIA name and logo were supplied by the product owner as a raster PNG; derived PNG variants live in `public/brand/`. No vector logo was supplied and none is claimed. No trademark registration, domain ownership or brand clearance is asserted; `tellurivia.com`, `.org` and `.io` are candidate domains only. The site has not been publicly deployed.

Data remains under its original licences (see the data catalog and `docs/data/sources.md`). Boundaries are Natural Earth depictions and imply no position on disputed territory.
