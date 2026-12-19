# Architecture

TELLURIVIA v1.0 is a statically exported Next.js application backed by a build-time data pipeline. There is no application server, database or user account system.

## System diagram

```mermaid
flowchart LR
  subgraph Sources
    OWID1[OWID co2-data<br/>GitHub raw CSV]
    OWID2[OWID energy-data<br/>GitHub raw CSV]
    WB[World Bank WDI API]
    CT[UN Comtrade API]
    NE[Natural Earth<br/>world-atlas 2.0.2]
    WC[world-countries 5.1.0]
    ED[Editorial register<br/>src/content/institutions.ts]
  end

  subgraph Pipeline["scripts/data (tsx, Node 22)"]
    F[fetch.ts<br/>retry, timeout, probe]
    R[(data/raw/&lt;source&gt;/&lt;date&gt;<br/>immutable + sha256)]
    B[build.ts<br/>normalise, derive, reject]
    S[(public/data.staging)]
    V[validate.ts<br/>zod schemas, checksums,<br/>entity refs, coverage]
    P[(public/data<br/>last-known-good)]
    REP[report.ts → docs/data/coverage-report.md]
  end

  subgraph App["Next.js 16 App Router (output: export)"]
    SRV[lib/data/server.ts<br/>fs loaders at build]
    PAGES[Prerendered routes<br/>280 HTML files]
    CLI[lib/data/client.ts<br/>deduped, abortable,<br/>zod-parsed fetch]
    GLOBE[GlobeView<br/>three + three-globe]
    MAP[ChoroplethMap<br/>d3-geo SVG]
    CHARTS[SVG charts<br/>d3-scale/d3-shape]
  end

  OWID1 & OWID2 & WB & CT --> F --> R --> B
  NE & WC & ED --> B
  B --> S --> V --> P --> REP
  P --> SRV --> PAGES
  P -->|/data/*.json| CLI --> GLOBE & MAP & CHARTS
  PAGES --> OUT[(out/)] --> HOST[Static host<br/>Apache .htaccess]
```

## Layers

| Layer | Location | Responsibility |
|---|---|---|
| Brand config | `src/config/brand.ts` | Single typed source for name, tagline, asset paths, export prefixes, candidate domains |
| Contracts | `src/lib/data/schemas.ts` | zod schemas (v1.0.0) for every artifact; shared by pipeline, validator, server and client |
| Indicator registry | `src/lib/data/indicator-registry.ts` | 60 indicators: definitions, units, scales, status rules, valid ranges, comparability notes |
| Pipeline | `scripts/data/*` | Fetch, normalise, derive, validate, swap, report |
| Server data | `src/lib/data/server.ts` | Reads artifacts from disk during `next build` for prerendering |
| Client data | `src/lib/data/client.ts`, `use-data.ts` | Fetches artifacts in the browser with dedupe, abort and schema validation |
| Visual primitives | `src/components/{maps,charts,ui}` | Globe, 2D map, line chart, ranking bars, tables, legends, search |
| Features | `src/features/*` | Explorer, compare, relationships, timeline, scenarios, journeys, catalog, profiles |
| Content | `src/content/*` | Domain copy, journeys, insights, annotations, scenarios, institutions |
| Routes | `src/app/*` | Pages, metadata, sitemap, robots, manifest, error and not-found states |

## Key flows

**Prerendering.** Server components read artifacts via `server.ts` and render meaningful HTML (tables, latest values, prose) so content is readable without JavaScript or WebGL. Functions are never passed to client components; client charts receive data plus a serialisable format spec.

**Interactive views.** Client components fetch `/data/indicators/<id>.json`, `/data/countries/<id>.json`, `/data/geo/countries-{50m,110m}.json` and friends on demand. Country profiles deliberately fetch their series client-side so 250 prerendered profiles do not each embed the same data (≈650 KB → ≈190 KB per page).

**Globe ↔ map.** The explorer keeps one URL-backed state (`i`, `y`, `c`, `m`, `o`). The globe and 2D map are two renderers of the same state; WebGL absence, context loss or `?webgl=off` switch to the map without losing selection, indicator or year.

**Rendering budget.** The globe renders on demand (on interaction, tween or auto-rotate), pauses when off-screen or the tab is hidden, caps device pixel ratio, uses lower-resolution geometry on low-power devices and disposes GPU resources on unmount.

## Release identity

A release id is `YYYY-MM-DD.<8 hex>` where the hash covers the input snapshot checksums, the pipeline version, the indicator registry and the institution register. Any change to inputs or transformation rules yields a new id. `public/data/release.json` lists a sha256 for every published artifact; `data/manifests/release-history.json` keeps prior releases.
