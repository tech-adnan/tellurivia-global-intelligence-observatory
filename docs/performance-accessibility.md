# Performance and accessibility findings

## Performance

Measured with `scripts/dev/perf.mjs` against the static export served locally (`serve@14`, gzip), 1440×900 viewport, Chrome + SwiftShader (no GPU), 4 vCPU Xeon @ 2.10 GHz. "Throttled" adds 150 ms latency, 1.6 Mbps down and 4× CPU slowdown. Single runs; treat as indicative.

| Route | LCP (unthrottled) | LCP (throttled) | CLS | Transfer |
|---|---|---|---|---|
| `/` | 136 ms | 764 ms | 0.001 | 1,529 KB |
| `/explore/` | — (no LCP candidate before data) | 5,548 ms | 0 | 1,442 KB |
| `/countries/ind/` | 132 ms | 964 ms | 0.003 | 793 KB |
| `/compare/` | 84 ms | 732 ms | 0.006 | 708 KB |
| `/data/` | 92 ms | 772 ms | 0.072 | 684 KB |

Against the directive's targets (LCP ≤ 2.5 s, CLS ≤ 0.1, INP ≤ 200 ms):
- **Landing, profiles, compare, catalog meet LCP and CLS** in this configuration.
- **Explorer misses LCP under throttling (5.5 s)**: it is a fully client-rendered workspace that waits for catalog, entities, topology and indicator data before painting meaningful content. Improvement path: prerender the layer panel and context text, and load the 50m topology after the first paint (110m first).
- **INP was not measured** (needs field data or scripted interaction tracing).
- Landing transfer is dominated by three.js + three-globe and the boundary topology; the globe is loaded lazily after the hero text.

Implemented techniques: static prerendering, route-level code splitting, lazy WebGL, on-demand rendering with off-screen/hidden-tab pause, DPR cap, low-power geometry, resource disposal, deduplicated fetches, client-side series loading for profiles (page weight ≈650 KB → ≈190 KB), immutable caching of hashed assets.

## Accessibility

Automated: axe-core finds **no serious or critical WCAG 2.1 A/AA violations** on eight key routes (see test report).

Implemented:
- Skip link, landmarks, one `h1` per page (verified on 18 routes), logical heading order.
- Every map and chart has a table or list alternative; the globe has a keyboard-accessible path via search, rankings table and 2D map.
- ARIA combobox (country search), tabs (country domains, scenarios), live regions for year/selection announcements, `aria-pressed` toggles.
- Missing data uses pattern + label, not colour alone; series use dash patterns as well as colour.
- Visible teal focus ring; minimum 40px targets for primary controls.
- `prefers-reduced-motion` disables auto-rotation, tweens and journey animation.
- Text contrast on Deep Space (computed with the WCAG formula): primary 16.8:1, secondary 10.6:1, muted 7.1:1.

Not yet done: manual screen-reader testing, Windows High Contrast review, 200–400% zoom review on every route.
