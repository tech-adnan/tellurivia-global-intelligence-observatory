# Test report — v1.0 (2026-12-19)

All results below were produced by commands run on 2026-12-19 in the build container (4 vCPU Intel Xeon @ 2.10 GHz, no GPU, Chrome with SwiftShader WebGL). Nothing here is projected.

| Check | Command | Result |
|---|---|---|
| ESLint (Next + React Compiler rules) | `pnpm lint` | **0 errors, 0 warnings** |
| TypeScript strict | `pnpm typecheck` | **pass** |
| Unit + integration | `pnpm test` | **49 pass, 1 skipped** (6 files; the trade-extract test runs only when trade data is published — it also passed with publication on) |
| Data release validation | `pnpm data:validate` | **pass** — release 2026-12-19.9dc044f9, 40 indicator artifacts, 236 country artifacts, 251 entities |
| Production static build | `pnpm build` | **pass** — 280 HTML files, `out/` 57 MB |
| End-to-end + accessibility | `PLAYWRIGHT_CHROME=/usr/bin/google-chrome pnpm test:e2e` | **63 pass, 2 skipped**, 0 fail (trade view also verified with publication on, incl. axe) |
| Dependency audit | `pnpm audit` | **No known vulnerabilities** |
| CSP against built site | `node scripts/dev/csp-check.mjs` | **No violations** on `/`, `/explore/`, `/countries/ind/`, `/compare/` |
| Branding audit | `grep -rniE "nexus|orbivanta|orionis"` (excluding node_modules, build output, and the archived directive) | **0 matches** |

The 2 skipped E2E cases are the mobile-only specs when run under the desktop project (`test.skip(!isMobile)`); they run and pass under the mobile project.

## Coverage of directive §35

**Unit** (`tests/unit`): coordinate conversion and great-circle maths (`geo`), CSV escaping incl. formula-injection and filename safety (`csv`), scenario formulas (`scenarios`), URL state parsing/serialising with invalid input (`url-state`), formatting, series gaps, ranks, colour scales and missingness (`format-series-scales`).

**Integration** (`tests/integration/artifacts.test.ts`): every artifact validates against its schema; catalog ↔ release ↔ artifact consistency; sha256 checksums match files; series reference known entities; coverage counts match observations; World aggregate present and excluded from country counts; strictly positive totals never published as zero; institution register integrity.

**End-to-end** (`tests/e2e`, run against the static export):
- *smoke*: 18 routes return 200, have exactly one `h1`, a TELLURIVIA title and no page errors (desktop and mobile); unknown route returns 404 page.
- *flows*: landing CTA → explorer; skip link; country search updates URL and context; 2D map click selects (WebGL off); indicator + year change reflected in URL and restored on reload; invalid deep links fall back without errors; compare preset + CSV export; relationships deep link; timeline play/pause; scenario edit + reset; scenario tabs; data catalog pending states, filter and external link `rel`; country profile history + CSV export; WebGL globe renders.
- *mobile*: menu opens, navigates, closes; explorer has no horizontal overflow.
- *a11y*: axe-core (WCAG 2.0/2.1 A + AA) reports **no serious or critical violations** on `/`, `/explore/`, `/countries/ind/`, `/compare/`, `/relationships/`, `/scenarios/`, `/data/`, `/methodology/`.

## Not covered automatically

- Firefox and Safari (only Chromium was available).
- Real GPU rendering performance (SwiftShader only).
- Screen-reader walkthroughs (NVDA/VoiceOver) — not performed.
- Offline / failed-fetch states are implemented (ErrorState with retry) but not exercised by E2E.
- World Bank and Comtrade adapters were exercised against the live APIs (World Bank partially, due to an upstream outage); there are no fixture-based adapter tests yet.

## Bugs found and fixed by testing

- OWID's current CSVs publish "World" without an ISO code, so the World aggregate was silently missing — fixed in the normaliser and guarded by an integration test.
- OWID publishes exact zeros for primary energy in some inhabited territories — now rejected as unrecorded (194 rows) and guarded by a test.
- The explorer layer panel rendered twice (sidebar + drawer), duplicating form ids — now one instance per breakpoint.
- Comtrade lists some reporters as their own partner (own goods returned); these are now excluded with a logged reason.
- A function prop passed from a server component broke prerendering — replaced with a serialisable format spec.
