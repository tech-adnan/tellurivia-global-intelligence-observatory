import Link from "next/link";
import { brand } from "@/config/brand";
import { buildMetadata } from "@/lib/metadata";
import { getCatalog, getEntities, getIndicatorArtifact, getInstitutions } from "@/lib/data/server";
import { DOMAINS } from "@/lib/data/indicator-registry";
import { defaultYear, fmt } from "@/lib/indicators";
import { latest } from "@/lib/series";
import { HeroGlobe } from "@/features/landing/HeroGlobe";
import { MembershipDemo } from "@/features/landing/MembershipDemo";
import { LineChart } from "@/components/charts/LineChart";
import { Logo } from "@/components/brand/Logo";
import { JOURNEYS } from "@/content/journeys";
import { SCENARIOS } from "@/content/scenarios";

export const metadata = buildMetadata({ path: "/" });

const PREVIEW_COUNTRIES = ["ind", "bra", "deu", "nga"];
const PREVIEW_INDICATORS = ["demographics.population", "energy.renewables_share_elec", "environment.co2_per_capita", "energy.energy_per_capita"];

export default function Home() {
  const catalog = getCatalog();
  const entities = getEntities();
  const names = Object.fromEntries(entities.map((e) => [e.id, e.name]));
  const { institutions, memberships } = getInstitutions();
  const ind = (id: string) => catalog.indicators.find((i) => i.id === id)!;
  const heroInd = ind("energy.renewables_share_elec");
  const heroYear = defaultYear(heroInd)!;
  const worldRenew = getIndicatorArtifact("energy.renewables_share_elec");
  const worldCoal = getIndicatorArtifact("energy.coal_share_elec");
  const { release } = catalog;
  const pending = catalog.indicators.filter((i) => !i.available).length;

  return (
    <>
      {/* ── Hero ── */}
      <section aria-labelledby="hero-title" className="relative overflow-hidden border-b border-line">
        <div className="mx-auto grid max-w-[1600px] items-center gap-6 px-4 sm:px-6 lg:min-h-[calc(100dvh-3.5rem)] lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
          <div className="relative z-10 pb-4 pt-12 lg:py-16">
            <p className="eyebrow mb-5">{brand.descriptor}</p>
            <h1 id="hero-title" className="sr-only">
              {brand.fullName}
            </h1>
            <div className="mb-6" aria-hidden="true">
              <Logo height={44} />
            </div>
            <p className="max-w-xl text-4xl font-semibold leading-[1.08] tracking-tight text-ink sm:text-5xl">{brand.tagline}</p>
            <p className="mt-6 max-w-lg text-lg leading-relaxed text-ink-2">
              {brand.supportingStatement} TELLURIVIA connects verified public data on economies, trade, energy, population, technology and the environment with geography, time and documented relationships.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link href="/explore/" className="btn btn-primary">
                Explore the World
              </Link>
              <Link href="/systems/" className="btn btn-secondary">
                Discover the Systems
              </Link>
            </div>
            <ul className="mt-10 grid max-w-lg grid-cols-2 gap-x-6 gap-y-2 sm:grid-cols-3" aria-label="Intelligence layers">
              {DOMAINS.map((d) => {
                const n = catalog.indicators.filter((i) => i.domain === d.id && i.available).length;
                return (
                  <li key={d.id}>
                    <Link href={`/systems/${d.id}/`} className="group flex items-baseline justify-between gap-2 border-t border-line pt-2 text-sm text-ink-2 hover:text-ink">
                      {d.name}
                      <span className={`tabular text-xs ${n ? "text-teal" : "text-ink-3"}`}>{n ? `${n} live` : "pending"}</span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
          <div className="relative h-[68vh] min-h-[420px] lg:h-[calc(100dvh-3.5rem)]">
            <HeroGlobe indicatorId={heroInd.id} indicatorLabel={heroInd.name} unitShort={heroInd.unitShort} precision={heroInd.precision} year={heroYear} />
          </div>
        </div>
      </section>

      {/* ── 1. Interconnected systems + 2. domain previews ── */}
      <section aria-labelledby="sys-title" className="mx-auto max-w-[1600px] px-4 py-20 sm:px-6">
        <div className="grid gap-10 lg:grid-cols-[minmax(0,4fr)_minmax(0,8fr)]">
          <div>
            <p className="eyebrow mb-3">Interconnected systems</p>
            <h2 id="sys-title" className="text-3xl font-semibold tracking-tight">
              No system operates alone.
            </h2>
            <p className="mt-4 leading-relaxed text-ink-2">
              Energy shapes industrial capacity. Trade moves emissions across borders. Population structure shapes labour markets. TELLURIVIA organises evidence into six domains and lets you follow the links between them — without collapsing them into a single score.
            </p>
          </div>
          <ol className="grid gap-px overflow-hidden rounded-lg border border-line bg-line sm:grid-cols-2 xl:grid-cols-3">
            {DOMAINS.map((d) => {
              const feat = catalog.indicators.find((i) => i.domain === d.id && i.available && i.featured);
              const art = feat ? getIndicatorArtifact(feat.id) : null;
              const w = art ? latest(art.years, art.series["agg-world"]) : null;
              return (
                <li key={d.id} className="bg-space p-6">
                  <Link href={`/systems/${d.id}/`} className="group block h-full">
                    <p className="eyebrow">{d.name}</p>
                    <p className="mt-2 text-sm leading-relaxed text-ink-2">{d.tagline}</p>
                    {feat && w ? (
                      <p className="mt-5">
                        <span className="tabular block text-2xl text-ink">{fmt(feat)(w.value)}</span>
                        <span className="text-xs text-ink-3">
                          World · {feat.shortName} · {w.year}
                        </span>
                      </p>
                    ) : feat ? (
                      <p className="mt-5 text-xs text-ink-3">{catalog.indicators.filter((i) => i.domain === d.id && i.available).length} indicators available</p>
                    ) : (
                      <p className="mt-5 text-xs text-amber">Awaiting World Bank data acquisition</p>
                    )}
                    <span className="mt-4 inline-block text-xs text-blue group-hover:underline">Open domain →</span>
                  </Link>
                </li>
              );
            })}
          </ol>
        </div>
      </section>

      {/* ── 3. Relationship demonstration ── */}
      <section aria-labelledby="rel-title" className="border-y border-line bg-sunken">
        <div className="mx-auto max-w-[1600px] px-4 py-20 sm:px-6">
          <p className="eyebrow mb-3">International relationships</p>
          <h2 id="rel-title" className="mb-8 max-w-2xl text-3xl font-semibold tracking-tight">
            Institutions bind economies together — and change over time.
          </h2>
          <MembershipDemo institutions={institutions} memberships={memberships} names={names} maxYear={release.yearRange[1]} />
        </div>
      </section>

      {/* ── 4. Country previews ── */}
      <section aria-labelledby="cty-title" className="mx-auto max-w-[1600px] px-4 py-20 sm:px-6">
        <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="eyebrow mb-3">Country intelligence</p>
            <h2 id="cty-title" className="text-3xl font-semibold tracking-tight">
              Every country, every observation year, every source.
            </h2>
          </div>
          <Link href="/countries/" className="btn btn-secondary btn-sm">
            Browse {entities.filter((e) => e.kind !== "aggregate").length} profiles
          </Link>
        </div>
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {PREVIEW_COUNTRIES.map((id) => (
            <Link key={id} href={`/countries/${id}/`} className="panel group p-5 transition-colors hover:border-line-strong">
              <p className="text-lg font-medium text-ink">{names[id]}</p>
              <dl className="mt-4 space-y-3">
                {PREVIEW_INDICATORS.map((iid) => {
                  const meta = ind(iid);
                  const a = getIndicatorArtifact(iid);
                  const l = a ? latest(a.years, a.series[id]) : null;
                  return (
                    <div key={iid} className="flex items-baseline justify-between gap-3 border-t border-line pt-2">
                      <dt className="text-xs text-ink-3">{meta.shortName}</dt>
                      <dd className="text-right">
                        <span className="tabular text-sm text-ink">{fmt(meta)(l?.value ?? null)}</span>
                        <span className="tabular ml-1.5 text-[11px] text-ink-3">{l?.year ?? ""}</span>
                      </dd>
                    </div>
                  );
                })}
              </dl>
            </Link>
          ))}
        </div>
      </section>

      {/* ── 5. Historical exploration ── */}
      <section aria-labelledby="hist-title" className="border-y border-line">
        <div className="mx-auto grid max-w-[1600px] gap-10 px-4 py-20 sm:px-6 lg:grid-cols-[minmax(0,4fr)_minmax(0,8fr)]">
          <div>
            <p className="eyebrow mb-3">Historical exploration</p>
            <h2 id="hist-title" className="text-3xl font-semibold tracking-tight">
              Follow change year by year — with every gap shown.
            </h2>
            <p className="mt-4 leading-relaxed text-ink-2">The world&apos;s electricity mix, as compiled by Ember via Our World in Data. Playback in the timeline only steps through years that have real observations.</p>
            <Link href="/timeline/?i=energy.renewables_share_elec" className="btn btn-secondary btn-sm mt-6">
              Open the timeline
            </Link>
          </div>
          {worldRenew && worldCoal && (
            <LineChart
              title="World share of electricity from renewables and coal"
              unit="% of electricity generation"
              years={worldRenew.years}
              series={[
                { id: "r", label: "Renewables (World)", color: "var(--pal-signal-teal)", values: worldRenew.series["agg-world"] ?? [] },
                { id: "c", label: "Coal (World)", color: "var(--pal-data-amber)", dash: "6 3", values: worldCoal.series["agg-world"] ?? [] },
              ]}
              valueFormat={{ precision: 1, unitShort: "%" }}
            />
          )}
        </div>
      </section>

      {/* ── 6. Scenario lab ── */}
      <section aria-labelledby="scn-title" className="mx-auto max-w-[1600px] px-4 py-20 sm:px-6">
        <p className="eyebrow mb-3">Scenario laboratory</p>
        <h2 id="scn-title" className="max-w-2xl text-3xl font-semibold tracking-tight">
          Transparent what-if arithmetic. Never a forecast.
        </h2>
        <div className="mt-8 grid gap-4 md:grid-cols-3">
          {SCENARIOS.map((s) => (
            <Link key={s.id} href={`/scenarios/?s=${s.id}`} className="panel p-6 hover:border-line-strong">
              <p className="text-base font-medium text-ink">{s.title}</p>
              <p className="mt-2 text-sm leading-relaxed text-ink-2">{s.summary}</p>
              <p className="tabular mt-4 text-xs text-ink-3">{s.formula}</p>
            </Link>
          ))}
        </div>
      </section>

      {/* ── 7. Journeys ── */}
      <section aria-labelledby="jr-title" className="border-y border-line bg-sunken">
        <div className="mx-auto max-w-[1600px] px-4 py-20 sm:px-6">
          <p className="eyebrow mb-3">Guided intelligence journeys</p>
          <h2 id="jr-title" className="max-w-2xl text-3xl font-semibold tracking-tight">
            Chapter-based explorations, built on the same data.
          </h2>
          <div className="mt-8 grid gap-4 md:grid-cols-3">
            {JOURNEYS.map((j) => (
              <Link key={j.slug} href={`/journeys/${j.slug}/`} className="group rounded-lg border border-line bg-space p-6 hover:border-line-strong">
                <p className="eyebrow">{j.chapters.length} chapters</p>
                <p className="mt-2 text-lg font-medium text-ink">{j.title}</p>
                <p className="mt-2 text-sm leading-relaxed text-ink-2">{j.summary}</p>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* ── 8. Transparency ── */}
      <section aria-labelledby="tr-title" className="mx-auto max-w-[1600px] px-4 py-20 sm:px-6">
        <div className="grid gap-10 lg:grid-cols-2">
          <div>
            <p className="eyebrow mb-3">Data transparency</p>
            <h2 id="tr-title" className="text-3xl font-semibold tracking-tight">
              Every number traces back to its source.
            </h2>
            <p className="mt-4 leading-relaxed text-ink-2">
              Each indicator carries its definition, unit, source, licence, retrieval date, transformation and known limitations. Missing data stays missing — never zero, never silently interpolated. Counts below are generated by the build pipeline for this release.
            </p>
            <div className="mt-6 flex gap-3">
              <Link href="/data/" className="btn btn-secondary btn-sm">
                Data catalog
              </Link>
              <Link href="/methodology/" className="btn btn-ghost btn-sm">
                Methodology
              </Link>
            </div>
          </div>
          <dl className="grid grid-cols-2 gap-px overflow-hidden rounded-lg border border-line bg-line">
            {[
              ["Indicators with data", `${release.counts.indicatorsAvailable} of ${release.counts.indicatorsRegistered}`],
              ["Observations", release.counts.observations.toLocaleString("en-US")],
              ["Entities with data", String(release.counts.countriesWithData)],
              ["Year range", `${release.yearRange[0]}–${release.yearRange[1]}`],
              ["Documented memberships", String(release.counts.memberships)],
              ["Pending acquisition", `${pending} indicators`],
            ].map(([k, v]) => (
              <div key={k} className="bg-space p-5">
                <dt className="text-xs text-ink-3">{k}</dt>
                <dd className="tabular mt-1 text-xl text-ink">{v}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      {/* ── 9. Final CTA ── */}
      <section className="border-t border-line">
        <div className="mx-auto flex max-w-[1600px] flex-col items-start gap-6 px-4 py-20 sm:px-6 md:flex-row md:items-center md:justify-between">
          <p className="max-w-xl text-2xl font-semibold tracking-tight">{brand.tagline} Start with a country, a system or a question.</p>
          <div className="flex gap-3">
            <Link href="/explore/" className="btn btn-primary">
              Explore the World
            </Link>
            <Link href="/journeys/" className="btn btn-secondary">
              Take a journey
            </Link>
          </div>
        </div>
      </section>
    </>
  );
}
