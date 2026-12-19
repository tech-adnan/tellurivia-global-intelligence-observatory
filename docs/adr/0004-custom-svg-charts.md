# ADR 0004 — Custom SVG charts instead of a charting library

**Status:** accepted (2026-12-19)

## Context
Charts must show gaps as gaps (never bridged), support log scales, mark years, expose keyboard readouts and ship table alternatives, all in the TELLURIVIA palette. Libraries such as ECharts or Recharts add 100–400 KB and fight these requirements (gap handling, a11y semantics).

## Decision
Build a small set of SVG components on d3-scale and d3-shape: `LineChart`, `RankingBars`, `SeriesTable`, `ColorLegend`.

## Consequences
- Precise control over missing-data rendering, focus behaviour and ARIA.
- Fewer chart types; new types cost engineering time.
