# Deploying to Hostinger (static)

> **Status: not deployed.** Nothing has been uploaded, no domain has been purchased and no DNS has been changed. Do these steps only with the product owner's authorisation.

TELLURIVIA v1.0 is a static site. Any Hostinger plan that serves files from `public_html` works; Node.js hosting is **not** required.

## 1. Build

```bash
nvm use            # Node 22 (see .nvmrc)
pnpm install --frozen-lockfile
pnpm check         # lint, typecheck, unit tests, data validation, build
# optional but recommended:
pnpm test:e2e
```

To emit canonical URLs, Open Graph URLs and an indexable `robots.txt`/`sitemap.xml`, set the final URL **before** building:

```bash
NEXT_PUBLIC_TELLURIVIA_SITE_URL=https://example.com NEXT_PUBLIC_TELLURIVIA_RELEASE_CHANNEL=production pnpm build
```

Without `NEXT_PUBLIC_TELLURIVIA_SITE_URL`, `robots.txt` disallows all crawling and canonical tags are omitted — safe for previews.

The output is `out/` (≈57 MB, 280 HTML files plus `/data` JSON and `/_next/static` assets).

## 2. Upload

1. hPanel → **Websites → Manage → File Manager** (or SFTP with the credentials from hPanel → *Files → FTP Accounts*).
2. Open `public_html/` for the target domain. Back up or remove the existing default files.
3. Upload the **contents** of `out/` (not the folder itself), including the hidden `.htaccess`. A zip upload + "Extract" in File Manager is fastest.

Command-line alternative (replace placeholders; do not commit credentials):

```bash
rsync -avz --delete -e "ssh -p <PORT>" out/ <USER>@<HOST>:~/domains/<DOMAIN>/public_html/
```

## 3. What `.htaccess` does

`public/.htaccess` is copied into `out/` by the build:

- Adds trailing slashes to directory routes and serves `/404.html` for unknown paths (`trailingSlash: true` exports `/route/index.html`).
- Security headers: CSP, `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, `X-Frame-Options: DENY`, `Permissions-Policy`, `Cross-Origin-Opener-Policy`.
- Caching: `/_next/static/*` immutable for a year; `/data/*` one hour with revalidation; HTML/RSC payloads always revalidate.
- Compression via `mod_deflate`; denies dotfiles; disables directory listings.

**CSP exception.** Static export cannot use per-request nonces and Next.js inlines its bootstrap scripts, so `script-src` includes `'unsafe-inline'`; React inline style attributes require `style-src 'unsafe-inline'`. All other directives are same-origin. This CSP was tested against the built site with no violations (`node scripts/dev/csp-check.mjs`).

## 4. HTTPS and domain

1. hPanel → **Security → SSL**: install the free SSL certificate for the domain.
2. Once HTTPS works, uncomment the HTTPS redirect and the `Strict-Transport-Security` header in `.htaccess` and re-upload it.
3. Domain: `tellurivia.com`, `.org`, `.io` are **candidates only** — ownership and availability are unconfirmed. Purchasing and DNS changes require explicit authorisation.

## 5. Verify after upload

- `/`, `/explore/`, `/countries/ind/`, `/data/` load; refresh on a deep link such as `/compare/?c=ind,chn` works.
- `/no-such-page/` returns the TELLURIVIA 404 page with status 404.
- Response headers include the CSP and cache headers (`curl -I https://<domain>/_next/static/...`).
- Browser console has no errors; the globe renders, and `?webgl=off` shows the 2D map.

## Compatibility

| Browser | Expected |
|---|---|
| Chrome / Edge (last 2) | Full experience incl. WebGL globe — **tested** (Chrome, swiftshader GL) |
| Firefox (last 2) | Full experience — not tested in this release |
| Safari 17+ (macOS, iOS) | Full experience — not tested in this release |
| No WebGL / context loss | Automatic 2D map fallback — **tested** (`?webgl=off`) |
| JavaScript disabled | Prerendered text, tables, profiles and methodology readable; interactive views show loading placeholders |

## Rollback

Each build is identified by its data release id (footer and `/data/release.json`). Keep a zip of every uploaded `out/` named `tellurivia-<git sha>-<release id>.zip`. To roll back, upload the previous zip's contents over `public_html/` (or rsync with `--delete`). No database or server state is involved.

## Data refresh

```bash
pnpm data:all       # needs network access to the source hosts
pnpm test && pnpm build
```

Commit the new `public/data`, manifests and coverage report, then redeploy. If a source fails, the previous artifacts stay in place and the coverage report shows the failure.
