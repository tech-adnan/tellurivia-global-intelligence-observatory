# Known limitations (v1.0)

## Data
- **World Bank WDI and UN Comtrade were unreachable** from the build environment. 25 registered indicators (GDP in current US$, trade openness, internet use, mobile subscriptions, R&D, life expectancy, urbanisation, etc.) and all bilateral trade flows are **pending acquisition**. The Technology domain therefore has no live indicators, and Trade is represented only by consumption-based CO₂ accounts.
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
