# Data sources and licence registry

The machine-readable registry is `scripts/data/sources.ts`; it is published with each release in `public/data/catalog.json` and shown on `/data/`. Acquisition outcomes for the current release are in `data/manifests/snapshots.json` and `docs/data/coverage-report.md`.

| Id | Source | Access method | Licence | Status in release 2026-12-19 | Attribution |
|---|---|---|---|---|---|
| `owid-co2` | Our World in Data — CO₂ and Greenhouse Gas Emissions (`owid/co2-data`) | CSV + codebook from the official GitHub repository (raw.githubusercontent.com) | CC BY 4.0 | **Ingested** | "Our World in Data — CO₂ and Greenhouse Gas Emissions", with the upstream source named per indicator (Global Carbon Project, Maddison Project, UN WPP, etc.) |
| `owid-energy` | Our World in Data — Energy (`owid/energy-data`) | CSV + codebook from the official GitHub repository | CC BY 4.0 | **Ingested** | "Our World in Data — Energy", upstream per indicator (Ember, Energy Institute, EIA) |
| `world-bank-wdi` | World Bank — World Development Indicators | API v2 (`api.worldbank.org/v2/country/all/indicator/<code>?format=json`), paginated | CC BY 4.0 (World Bank Open Data terms; some series carry third-party restrictions) | **Partial** — 5 of 25 series ingested; API returned HTTP 502 for the rest on 2026-12-19 | "World Bank, World Development Indicators" + series source organisation |
| `un-comtrade` | UN Comtrade — bilateral merchandise trade (HS TOTAL) | Public preview API, or keyed API with `TELLURIVIA_COMTRADE_KEY` | UN Comtrade terms of use; redistribution conditions must be confirmed before publishing | **Acquired, not published** — 2024, 12 reporters, 5,224 records; publication gated by `TELLURIVIA_PUBLISH_COMTRADE=1` | "UN Comtrade, United Nations Statistics Division" |
| `natural-earth` | Natural Earth Admin 0 countries 1:50m / 1:110m v4.1.0 via `world-atlas@2.0.2` | Pinned npm package | Public domain (Natural Earth); world-atlas packaging ISC | **Ingested** | "Made with Natural Earth" |
| `mledoze-countries` | `world-countries@5.1.0` (mledoze/countries): names, codes, regions, area | Pinned npm package | ODbL 1.0 | **Ingested** | "mledoze/countries contributors (ODbL)" |
| `tellurivia-editorial` | Institutional memberships register (`src/content/institutions.ts`) | In-repository, hand-curated | Project content; facts referenced to each institution's official page | **Ingested** | Source URL per institution |

## Rules applied

- Only documented, official endpoints are used; no endpoint was invented and nothing is scraped.
- Requests use timeouts, retries with exponential backoff and `Retry-After`; a blocked host is recorded as `blocked`, not retried indefinitely.
- An unavailable source never causes values to be substituted from elsewhere, estimated or zero-filled.
- Redistribution: OWID (CC BY 4.0), Natural Earth (public domain) and mledoze/countries (ODbL, attributed; the derived entity list is published under the same terms) permit redistribution with attribution. UN Comtrade: the legacy licence (comtrade.un.org/licenseagreement.html) prohibits redistribution without written permission, while UNSD's current help-centre guidance exempts free public visualisations and limited extracts (under 100,000 original records) with the credit "Source: UN Comtrade". Publication is therefore the product owner's decision and is off by default.

## Candidate sources not integrated in v1.0

IMF, ILOSTAT, ITU, UNDP, FAOSTAT, OpenStreetMap and NASA datasets were listed in the directive as candidates. They were not integrated: the technology domain in particular depends on ITU/World Bank series. Each would need verification of access method and redistribution terms before use.
