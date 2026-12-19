# ADR 0003 — three.js + three-globe for the 3D Earth, d3-geo for 2D

**Status:** accepted (2026-12-19)

## Context
The explorer needs a performant interactive globe with country polygons, selection, arcs and smooth camera moves, plus an equivalent 2D view for accessibility and unsupported devices.

## Options considered
- **React Three Fiber + drei**: ergonomic but adds a reconciler per frame and a larger bundle; on-demand rendering and disposal need care either way.
- **Cesium / deck.gl / MapLibre globe**: powerful, but heavy, tile/token oriented, or overkill for choropleth polygons.
- **three-globe on plain three.js**: purpose-built polygon/arc layers, small API, full control of the render loop.

## Decision
Use three 0.187 with three-globe 2.45 and `OrbitControls`, wrapped imperatively in `GlobeView`. Picking raycasts the sphere and resolves the country with d3 `geoContains`. The 2D fallback (`ChoroplethMap`) uses d3-geo Equal Earth (or orthographic for locator maps) on SVG with the same colour scales.

## Consequences
- Rendering is on demand and pauses when hidden; React does not re-render per frame.
- Both renderers share state through the URL; tests run the 2D path deterministically with `?webgl=off`.
