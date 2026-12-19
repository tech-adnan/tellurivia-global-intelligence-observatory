# Release notes

## v1.0.0 — 2026-12-19 (branch `release/v1.0`, not deployed)

First complete release of **TELLURIVIA — Global Systems Intelligence Observatory**.

### Product
- Landing page with live data globe, six domain summaries and computed proof points.
- Global explorer: 3D globe (three.js/three-globe) and 2D map sharing one URL state; 35 indicators across five domains; year playback; rankings table; membership overlay with schematic arcs; share links; fullscreen; keyboard shortcuts (`/`, `[`, `]`).
- 250 country/territory profiles with latest values (each with its own year and status), history charts with World comparison, locator map, memberships, CSV/JSON export.
- Compare (2–4 entities, presets, latest-available or common-year), relationships, timeline with sourced annotations, scenario lab (3 models), 3 guided journeys, 3 insights, data catalog with CSV downloads, methodology, about, privacy, terms.

### Data
- Release `2026-12-19.9dc044f9`: 40/60 indicators, 235 entities with data, 194,022 observations (2000–2025), 6,025 rejected rows with reasons (5,720 are World Bank regional/income aggregates, which are out of scope by design).
- Sources ingested: OWID CO₂ and energy datasets (CC BY 4.0), Natural Earth boundaries, mledoze/countries registry, editorial institutions register (9 institutions, 130 memberships).
- World Bank WDI: 5 of 25 series ingested; the API returned HTTP 502 for every uncached query during the build, so 20 series remain pending. The fetcher now keeps successful series, reuses same-day downloads and stops after 3 consecutive failures.
- UN Comtrade: 2024 bilateral flows for 12 reporters acquired (5,224 records). The Relationships trade view (partners map, ranked partners with shares of the reporter's total, balance, CSV export) is built and tested but **not published** pending the redistribution decision.

### Engineering
- Next.js 16 static export, React 19, TypeScript strict, Tailwind 4.
- Snapshot-first pipeline with checksums, staging, validation and last-known-good swap.
- 50 unit/integration tests (1 runs only when trade data is published), 63 E2E/accessibility tests, lint clean, `pnpm audit` clean.
- Apache `.htaccess` with CSP and caching for Hostinger static hosting; CI workflow.

### Known issues
See [known-limitations.md](known-limitations.md).
