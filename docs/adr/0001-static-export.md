# ADR 0001 — Static export for v1.0

**Status:** accepted (2026-12-19)

## Context
The target host is Hostinger. Shared plans serve static files through Apache; Node hosting depends on the plan, which is not confirmed. The product has no user accounts, writes or secrets at runtime.

## Decision
Use Next.js App Router with `output: "export"`, `trailingSlash: true` and unoptimised images. All routes are prerendered (`generateStaticParams` with `dynamicParams = false`). Data is shipped as versioned JSON artifacts under `/data`.

## Consequences
- Works on any static host; deployment is a file upload. Rollback is re-uploading a previous `out/`.
- No server-side API, so no API keys reach the client and there is no SSRF surface.
- No per-request CSP nonces: `script-src` needs `'unsafe-inline'` for Next.js bootstrap scripts (documented in the deployment guide).
- Features requiring a server (live API proxying, personalised data) are out of scope for v1.0.
- `cacheComponents` and partial prefetching must stay disabled (incompatible with static export in Next 16).
