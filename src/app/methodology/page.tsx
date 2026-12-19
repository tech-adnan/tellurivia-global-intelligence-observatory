import Link from "next/link";
import { buildMetadata } from "@/lib/metadata";
import { getCatalog } from "@/lib/data/server";
import { PageHeader, Container } from "@/components/layout/PageHeader";

export const metadata = buildMetadata({ title: "Methodology and limitations", description: "How TELLURIVIA acquires, validates, transforms and presents data — and what it cannot tell you.", path: "/methodology/" });

export default function MethodologyPage() {
  const { release } = getCatalog();
  const sections = [
    ["pipeline", "Data pipeline"],
    ["missing", "Missing data"],
    ["status", "Observation status"],
    ["transform", "Transformations"],
    ["scales", "Colour scales and rankings"],
    ["boundaries", "Geographic boundaries"],
    ["comparability", "Comparability"],
    ["relationships", "Relationships"],
    ["scenarios", "Scenarios"],
    ["uncertainty", "Uncertainty"],
    ["reproduce", "Reproducing the data"],
    ["corrections", "Corrections policy"],
  ];
  return (
    <>
      <PageHeader eyebrow="Methodology" title="Methodology and limitations" lead="What TELLURIVIA does to the data between the source and your screen — and the questions it cannot answer." crumbs={[{ href: "/", label: "Home" }, { label: "Methodology" }]} />
      <Container className="grid gap-12 py-10 lg:grid-cols-[14rem_minmax(0,1fr)]">
        <nav aria-label="On this page" className="hidden lg:block">
          <ul className="sticky top-20 space-y-2 text-sm">
            {sections.map(([id, label]) => (
              <li key={id}>
                <a href={`#${id}`} className="text-ink-3 hover:text-ink">
                  {label}
                </a>
              </li>
            ))}
          </ul>
        </nav>
        <article className="prose-t max-w-3xl">
          <p>
            TELLURIVIA is an educational observatory. It does not produce forecasts, financial advice, policy prescriptions, national risk scores or intelligence assessments. This page describes the current release, <code>{release.releaseId}</code>.
          </p>
          <h2 id="pipeline">Data pipeline</h2>
          <p>
            Source adapters download raw, immutable snapshots and record their SHA-256 checksums and retrieval timestamps. A normalisation step maps every row to the canonical entity registry using ISO 3166-1 codes only — never display names — and rejects malformed values, invalid years, unknown entity codes and out-of-range values, recording the reason. Artifacts are validated against versioned schemas and published only if the whole release passes; otherwise the last known-good release stays in place. In this release {release.counts.rejectedRows} source rows were rejected (historical entities without a current ISO code, such as the Netherlands Antilles).
          </p>
          <h2 id="missing">Missing data</h2>
          <p>
            A missing observation is stored as <code>null</code> and shown as &quot;No data&quot; with a hatched pattern on maps and a break in line charts. Missing values are never treated as zero, never forward-filled and never interpolated. Rankings include only countries observed in the selected year.
          </p>
          <h2 id="status">Observation status</h2>
          <p>
            Each value carries a status: <em>observed</em>, <em>estimated</em>, <em>modelled</em>, <em>projected</em> or <em>missing</em>. Status rules are declared per indicator — for example, population values from 2024 onward are UN World Population Prospects projections; consumption-based emissions are modelled; ILO unemployment figures are modelled estimates. Retrieval dates are never presented as observation dates.
          </p>
          <h2 id="transform">Transformations</h2>
          <p>Values are published as reported by the source. Two indicators are derived by TELLURIVIA, deterministically and reproducibly:</p>
          <ul>
            <li>GDP per capita (PPP): Maddison GDP ÷ population for the same entity and year; missing or zero denominators produce no value.</li>
            <li>Population growth: year-on-year percentage change, computed only when both consecutive years exist.</li>
          </ul>
          <h2 id="scales">Colour scales and rankings</h2>
          <p>
            Sequential scales run from dark blue through teal to amber; diverging scales are centred on a meaningful midpoint (usually zero) and use blue and amber — never red versus green alone. Each indicator declares a linear or logarithmic scale. Colour domains are computed across all years and countries of an indicator so that playback is comparable over time; values beyond the 2nd–98th percentile take the end colours, which the legend discloses. Rankings describe values, not performance.
          </p>
          <h2 id="boundaries">Geographic boundaries</h2>
          <p>
            Boundaries come from Natural Earth Admin 0 (v4.1.0, 1:50m for the explorer and 1:110m for small maps), packaged by world-atlas. Natural Earth depicts de facto boundaries; their use implies no position on any dispute. A few features have no ISO code: Kosovo is mapped explicitly to its entity; Somaliland, Northern Cyprus, the Siachen Glacier and the Indian Ocean Territories have no separate data entity and appear without values. Small states without a polygon at these scales are selectable through search. Map points used for camera targeting are representative coordinates, not capitals.
          </p>
          <h2 id="comparability">Comparability</h2>
          <p>
            Nominal, real and PPP measures are never mixed on one axis. Electricity shares are never presented as shares of total energy. Territorial and consumption-based emissions are always labelled. Each indicator lists its comparability warnings in the <Link href="/data/">data catalog</Link>.
          </p>
          <h2 id="relationships">Relationships</h2>
          <p>
            Institutional memberships are a curated register of nine institutions, with the year each membership took effect and links to official member pages. It is not exhaustive. TELLURIVIA does not infer alliances, hostility, influence or causality from memberships or trade. Arcs on the globe for shared memberships are schematic and do not depict transport routes. Bilateral trade flows are not available in this release.
          </p>
          <h2 id="scenarios">Scenarios</h2>
          <p>
            The scenario laboratory contains deterministic arithmetic models — electricity-mix carbon intensity, direct trade exposure and the age-dependency ratio. Formulas are unit-tested with known examples. Inputs that are not reported data are labelled illustrative. Results are not forecasts.
          </p>
          <h2 id="uncertainty">Uncertainty</h2>
          <p>
            Sources do not publish uniform uncertainty ranges, so TELLURIVIA shows status labels and source limitations instead of invented error bars. Latest-year values are often preliminary and are revised in later releases. Land-use emissions and consumption-based accounts carry substantially larger uncertainty than fossil CO₂ estimates.
          </p>
          <h2 id="reproduce">Reproducing the data</h2>
          <p>From a clone of the repository with Node.js 22:</p>
          <pre className="overflow-x-auto rounded-md border border-line bg-sunken p-4 text-xs text-ink-2">
            <code>{`pnpm install\npnpm data:fetch      # download raw snapshots (records checksums)\npnpm data:build      # normalise, validate, publish to public/data\npnpm data:validate   # re-check artifacts against schemas and checksums\npnpm data:report     # write docs/data/coverage-report.md`}</code>
          </pre>
          <p>World Bank and UN Comtrade adapters require network access to their APIs; in the build environment for this release those hosts were unreachable, so their indicators are registered but marked &quot;pending acquisition&quot;.</p>
          <h2 id="corrections">Corrections policy</h2>
          <p>
            Errors in data handling, registers or editorial text are corrected in the next release, recorded in the release notes and the repository history, and the release identifier changes. Report issues through the{" "}
            <a href="https://github.com/tech-adnan/tellurivia-global-intelligence-observatory/issues" rel="noopener noreferrer">
              repository issue tracker
            </a>
            .
          </p>
        </article>
      </Container>
    </>
  );
}
