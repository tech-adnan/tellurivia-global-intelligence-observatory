# Design system

Tokens live in `src/app/globals.css` (CSS custom properties, exposed to Tailwind 4 via `@theme`). Brand constants (name, tagline, asset paths) live in `src/config/brand.ts`. Component classes are defined inside `@layer components` so Tailwind utilities can override them.

## Palette (Amendment §41)

| Token | Hex | Role |
|---|---|---|
| `--pal-deep-space` | `#070B12` | Page background |
| `--pal-observatory` | `#101925` | Raised panels, table headers |
| `--pal-intelligence-blue` | `#4F9DFF` | Primary accent, selection, primary buttons |
| `--pal-signal-teal` | `#49D6CB` | Secondary accent, focus ring, "observed"/live states, membership overlay |
| `--pal-data-amber` | `#E9B66D` | Caution, "pending acquisition", diverging high end |
| `--pal-lunar-white` | `#E8EDF5` | Primary text |
| `--pal-muted-slate` | `#8290A3` | Secondary series (e.g. World), quiet UI |
| `--pal-subtle-border` | `#243142` | Hairlines |

Semantic aliases: `--surface-*`, `--border-*`, `--text-*` (`--text-muted` #8F9CAE gives 7.1:1 on Deep Space), `--state-*`, `--viz-*`.

## Typography

Geist Sans for UI and prose, Geist Mono for numbers, codes and eyebrows (self-hosted through the `geist` package; no external font requests). Numbers use tabular figures (`.tabular`). Body text is 16px with 1.6–1.75 line height; headings use tight tracking.

## Data visualisation

- **Sequential** scale (`SEQUENTIAL_STOPS` in `src/lib/scales.ts`): dark blue `#1a3d63` → Intelligence Blue → Signal Teal → pale amber. Low values stay distinguishable from the ocean.
- **Diverging** scale: blue ↔ neutral ↔ amber, centred on a meaningful midpoint (e.g. 0 for net embedded CO₂).
- **Log / symlog** where values span orders of magnitude; the legend states the scale type.
- Colour domains clamp to the 2nd–98th percentile and say so ("Extremes clamped").
- **Missing data** is a hatched neutral grey (`#2b323c` + diagonal hatch), never a colour from the scale and never zero.
- Categorical series use `CATEGORICAL` colours *plus* distinct dash patterns (`DASHES`) so lines are distinguishable without colour.
- Gaps in time series are drawn as breaks; isolated observations as dots.
- Every chart and map has a table alternative or an accessible list.

## Components

| Class / component | Use |
|---|---|
| `.btn` (`-primary`, `-secondary`, `-ghost`, `-sm`, `-icon`) | Buttons; min 40px target (32px for `-sm` in dense toolbars) |
| `.field`, `.label` | Inputs and selects |
| `.panel` | Raised container with subtle border |
| `.data-table` | Tables; sticky header, mono numerals, row headers as `th[scope=row]` |
| `.prose-t` | Editorial prose |
| `.eyebrow` | Mono uppercase section labels |
| `.skeleton` | Loading placeholders (respect reduced motion) |
| `StatusBadge` | observed / estimated / modelled / projected |
| `Notice` | info / caution callouts |
| `ErrorState`, `EmptyState`, `LoadingBlock` | Async states with retry |
| `CountrySearch` | ARIA 1.2 combobox with keyboard navigation |
| `ColorLegend` | Gradient, ticks, missing key, unit, scale type |

## Motion

Durations 120 / 220 / 420 ms with `cubic-bezier(0.22,1,0.36,1)`. Globe auto-rotation, fly-to tweens, journey rotation and playback are disabled or replaced by instant transitions under `prefers-reduced-motion: reduce`.

## Brand assets

`public/brand/` holds PNGs derived from the supplied logo by `scripts/brand/build_assets.py`: transparent logo (dark backgrounds), light-background variant (wordmark recoloured to Deep Space), symbol, app icons (192/512, Apple touch), favicons (16/32/48 and `favicon.ico`) and a 1200×630 Open Graph image. The master is `assets/brand/tellurivia-logo-supplied.png`. No SVG logo exists because the supplied art is raster; wrapping the PNG in an SVG would misrepresent it as vector.
