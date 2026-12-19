# ADR 0002 — Our World in Data as the primary live source; World Bank and Comtrade pending

**Status:** accepted (2026-12-19)

## Context
The directive prefers the World Bank for broad indicator coverage and UN Comtrade for bilateral trade, subject to verification. From the build environment, `api.worldbank.org`, `comtradeapi.un.org` and `ourworldindata.org` were unreachable (network policy). OWID publishes its CO₂ and energy datasets, with codebooks, in official GitHub repositories (`owid/co2-data`, `owid/energy-data`) under CC BY 4.0, which were reachable.

## Decision
- Ingest the two OWID datasets as the live source for v1.0 (35 indicators).
- Keep World Bank (25 indicators) and Comtrade (12-reporter scope) adapters implemented and registered, with status recorded as `blocked` in `data/manifests/snapshots.json`.
- Show those indicators as **pending acquisition** in the UI. Never substitute other figures, estimates or zeros.

## Consequences
- Energy, environment and part of economy/demographics are well covered; technology and bilateral trade are not.
- Trade appears only through OWID's consumption-based CO₂ accounts ("CO₂ embedded in trade"), labelled as such.
- Once the hosts are reachable, `pnpm data:all` populates the pending indicators without code changes.

## Update (2026-12-19, later the same day)
Network access to the three hosts was granted. Five World Bank series were ingested before the World Bank API began returning HTTP 502 for all uncached queries; the remaining 20 stay pending. The UN Comtrade 2024 extract (12 reporters) was acquired; publication is gated by `TELLURIVIA_PUBLISH_COMTRADE=1` pending the redistribution decision.
