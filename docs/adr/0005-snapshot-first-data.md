# ADR 0005 — Snapshot-first, validated data releases

**Status:** accepted (2026-12-19)

## Decision
Raw downloads are written once to `data/raw/<source>/<date>/` with sha256 checksums (raw files are git-ignored; checksums are committed). The build reads only snapshots, writes to a staging directory, validates, then atomically swaps into `public/data`. On any failure the previous release stays live (last-known-good). Rows that fail parsing, mapping or range checks are rejected with a reason in `data/manifests/rejected-rows.json`.

## Consequences
Builds are reproducible from snapshots; the site never depends on a source being up at request time; every published number can be traced to a file and checksum.
