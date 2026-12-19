# Known limitations (v1.0)

## Data
- **20 of 25 World Bank WDI series are pending**: the World Bank API returned HTTP 502 for every uncached query on 2026-12-19. Pending include unemployment, exports/imports, trade openness, FDI, electricity access, urbanisation, life expectancy, fertility, age structure, population density, internet use, mobile and broadband subscriptions, R&D and forest area. The Technology domain therefore has no live indicators yet. Re-run `pnpm data:fetch world-bank-wdi && pnpm data:build` when the API recovers.
- **UN Comtrade bilateral flows are acquired but not published** until the redistribution basis is confirmed. Coverage, once published, is 12 reporters for 2024 (reporter-side values only; mirror flows are not reconciled). Until then, the Trade domain shows OWID consumption-based CO₂ accounts only.
- Economic output uses Maddison Project GDP (PPP, constant 2011 int-$) via OWID, which ends in 2022.
- Latest values differ by indicator (2022–2025). Profiles show each value's own year; they are not a single-year snapshot.
- OWID population after 2024 is a UN WPP projection and is labelled `projected`.
- 194 source rows with zero primary energy for inhabited territories were rejected as unrecorded; those territories show "No data" for those years.
- OPEC lists current members only; historical OPEC overlays under-count former members (see `docs/data/institutions.md`). Venezuela's Mercosur suspension is noted but not modelled as an inactive period.

## Scenarios
- Electricity-mix model uses IPCC AR5 lifecycle medians; the oil factor (650 gCO₂e/kWh) is illustrative. Results can differ from Ember's reported intensity, which is shown alongside for reference.
- Trade-exposure and dependency-ratio models use illustrative inputs because their baseline data (Comtrade, WDI) is pending. They are labelled as such and are not country assessments.

## Product
- No bilateral trade arcs: explorer arcs are schematic links between co-members of an institution.
- The explorer is fully client-rendered; under a throttled profile its LCP is ≈5.5 s (see performance findings).
- Tested in Chromium only. Firefox and Safari are expected to work but were not tested.
- No manual screen-reader audit yet.
- No walkthrough video was recorded; see the case study for reproducible capture steps.

## Brand and legal
- The logo is a single supplied raster PNG; no vector master exists.
- No trademark, domain ownership or brand clearance is claimed. Candidate domains are unverified.
- Not deployed; no analytics; privacy and terms describe a site with no tracking or accounts.
