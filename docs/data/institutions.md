# Institutional relationships register

`src/content/institutions.ts` is a hand-curated register of 9 institutions and 130 memberships with the year each membership began (and ended, where applicable). It is validated by the pipeline and published as `public/data/institutions.json`.

| Institution | Kind | Reference used |
|---|---|---|
| European Union | Political and economic union | european-union.europa.eu — EU countries |
| OECD | Intergovernmental organisation | oecd.org — Members and partners |
| G7 | Intergovernmental forum | Global Affairs Canada — G7 page |
| G20 | Intergovernmental forum | Australian DFAT — G20 page (country members only; the EU and African Union are not countries) |
| ASEAN | Regional organisation | asean.org |
| USMCA | Trade agreement | USTR — USMCA |
| Mercosur | Customs union | mercosur.int — What is MERCOSUR |
| GCC | Regional organisation | gcc-sg.org — About us |
| OPEC | Commodity organisation | opec.org |

Reviewed: 2026-12-19. Links for G7, G20, GCC and Mercosur were updated during review because presidency-specific sites (e.g. the 2024 G7 site, g20.org) rotate.

## Conventions

- A membership is active in year *y* if `since ≤ y` and (`until` is null or `y < until`).
- The United Kingdom's EU membership is recorded as 1973–2020.
- OPEC lists **current members only** (12 as of review). Former members such as Qatar (left 2019), Ecuador (left 2020) and Angola (left 2024) are not in the register, so historical OPEC overlays before those exits under-count membership. Gabon's earlier 1975–1995 membership is noted but not modelled.
- Venezuela is listed as a Mercosur state party since 2012 with a note that it has been **suspended since 2016**; the overlay treats it as a member, and the note is shown alongside.
- Memberships describe institutional ties only. Arcs drawn between co-members in the explorer are **schematic** — they do not represent trade, transport or any flow.

## Updating

Edit the file, set `REVIEWED` to the review date, run `pnpm data:build && pnpm test`, and record the change in the release notes.
