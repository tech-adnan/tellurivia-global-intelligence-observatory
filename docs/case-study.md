# Case study — TELLURIVIA

*An interactive global intelligence observatory, built as a single static web application.*

![Landing](screenshots/desktop-landing.png)

## Problem

Public data on how countries produce energy, emit carbon, grow and connect is abundant but scattered, and most visual "world dashboards" blur the lines between observation, estimate and invention: missing values become zeros, aggregates are ranked alongside countries, and models are presented as facts. The brief was to build a flagship-quality observatory that is visually ambitious **and** scientifically honest, hostable on inexpensive static hosting.

## Approach

**Honesty as a design constraint.** Every value carries its year and an observation status; missing data has its own hatched visual and is never zero; indicators that could not be acquired are listed as *pending* instead of disappearing; scenario models show their formula, inputs and sensitivity.

**Snapshot-first data.** A TypeScript pipeline downloads sources once, checksums them, normalises and validates into a staging folder, and only then swaps the release in. A release id fingerprints inputs *and* transformation rules.

**Two renderers, one state.** The 3D globe and the 2D map read and write the same URL state, so a shared link works everywhere, including devices without WebGL.

## Design

![Explorer](screenshots/desktop-explorer-globe.png)

The palette (Deep Space, Observatory, Intelligence Blue, Signal Teal, Data Amber) was set by the brand amendment. The sequential colour ramp starts at a blue that stays distinct from the ocean, and missing data uses a neutral hatch so it never reads as "low". Numbers are set in Geist Mono with tabular figures; the interface is dense but calm, with panels rather than cards.

| Compare | Scenario lab |
|---|---|
| ![Compare](screenshots/desktop-compare.png) | ![Scenarios](screenshots/desktop-scenarios.png) |

| Data catalog | Mobile explorer |
|---|---|
| ![Catalog](screenshots/desktop-catalog.png) | ![Mobile](screenshots/mobile-explorer.png) |

## Architecture

Next.js 16 static export (280 HTML files), React 19, TypeScript strict, Tailwind 4, three.js + three-globe, d3-geo/scale/shape, zod. See [architecture.md](architecture.md).

## Challenges and trade-offs

- **Blocked sources.** World Bank and UN Comtrade were unreachable from the build environment. Rather than fill gaps from secondary sources, the adapters were kept, their indicators registered, and the UI shows them as pending. When access was granted, five World Bank series and the Comtrade extract were ingested without code changes to the product; the World Bank API then failed upstream, so the fetcher was hardened to keep partial progress. The product is narrower than planned, but nothing in it is invented.
- **Upstream format drift.** OWID's current CSVs publish the World row without an ISO code, which silently removed the World aggregate. An integration test now asserts it is present.
- **Licensing before publishing.** UN Comtrade's legacy licence and its current help-centre guidance differ on redistribution, so the trade view ships behind a build switch and the decision is the product owner's.
- **Implausible zeros.** Some territories show 0 TWh primary energy upstream. A `strictlyPositive` rule rejects these as unrecorded rather than publishing them.
- **Page weight.** Prerendering 250 profiles initially embedded each profile's full series twice (HTML + RSC payload), ≈650 KB per page. Moving series loading to the client cut it to ≈190 KB.
- **Static hosting vs CSP.** Without a server there are no nonces, so `script-src 'unsafe-inline'` is a documented exception; everything else is same-origin.

## Results (measured, not projected)

- 40 live indicators, 235 entities, 194,022 observations; 20 indicators pending a World Bank API outage; 5,224 Comtrade flows acquired and held back pending a licence decision.
- 50 unit/integration and 63 end-to-end/accessibility tests passing; axe reports no serious/critical issues on 8 key routes.
- Landing LCP 0.76 s under a throttled profile in the test container; explorer 5.5 s (identified for improvement).
- No deployment, user numbers or testimonials exist yet.

## Reproducing the screenshots / a walkthrough

```bash
pnpm build && pnpm start:static
REDUCED=1 node scripts/dev/screenshot.mjs "http://localhost:4173/explore/?c=ind" shot.png 1440 900 4000
```

For a walkthrough recording, use Playwright's `recordVideo` context option against the same server, or a screen recorder while following: landing → Explore the World → search "Kenya" → change indicator → play years → Compare preset → Scenario lab.
