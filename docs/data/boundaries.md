# Boundaries and contested entities

Boundaries come from **Natural Earth Admin 0 (v4.1.0)** at 1:50m (explorer map, globe) and 1:110m (small maps), packaged by `world-atlas@2.0.2`. Natural Earth depicts de facto boundaries. **Depiction on TELLURIVIA implies no position on the legal status of any territory or boundary.** This statement appears on maps and in the methodology page.

## Mapping polygons to data entities

Natural Earth features are matched to entities by ISO 3166-1 numeric id. Features without an id are handled explicitly (`data/manifests/boundary-unmapped.json`):

| Natural Earth feature | Treatment |
|---|---|
| Kosovo | Mapped to entity `xkx` (no ISO 3166-1 code; `XKX` is a user-assigned code used by some agencies) |
| Somaliland | Drawn, no data entity (sources report it within Somalia) |
| N. Cyprus | Drawn, no data entity (sources report Cyprus as a whole) |
| Siachen Glacier | Drawn, no data entity |
| Indian Ocean Ter. | Drawn, no data entity |

Polygons without a data entity are rendered with the "no data" hatch and labelled with their Natural Earth name.

## Entities with contested status

Four entities have kind `disputed` and carry a neutral note shown on their profile: Kosovo (`xkx`), Taiwan (`twn`), Western Sahara (`esh`) and Palestine (`pse`). They appear separately only because statistical sources report them separately.

## Aggregates

`agg-world` is OWID's world total. It is never ranked against countries and is excluded from colour-scale domains and country coverage counts; where shown it is labelled "World (source aggregate)".
