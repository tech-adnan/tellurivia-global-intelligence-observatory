import Link from "next/link";
import { notFound } from "next/navigation";
import { buildMetadata } from "@/lib/metadata";
import { getCatalog, getEntities, getIndicatorArtifact } from "@/lib/data/server";
import { DOMAINS, domainName } from "@/lib/data/indicator-registry";
import { DomainIdSchema, type DomainId } from "@/lib/data/schemas";
import { defaultYear, fmt } from "@/lib/indicators";
import { rank, valueAt, median } from "@/lib/series";
import { CATEGORICAL, DASHES } from "@/lib/scales";
import { PageHeader, Container } from "@/components/layout/PageHeader";
import { RankingBars } from "@/components/charts/RankingBars";
import { LineChart } from "@/components/charts/LineChart";
import { EmptyState, Notice } from "@/components/ui/States";
import { IndicatorMap } from "@/features/catalog/IndicatorMap";
import { SYSTEM_CONTENT } from "@/content/systems";

export const dynamicParams = false;
export function generateStaticParams() {
  return DOMAINS.map((d) => ({ domain: d.id }));
}

export async function generateMetadata({ params }: { params: Promise<{ domain: string }> }) {
  const { domain } = await params;
  const d = DOMAINS.find((x) => x.id === domain);
  return buildMetadata({ title: d ? `${d.name} system` : "System", description: d?.tagline, path: `/systems/${domain}/` });
}

export default async function SystemPage({ params }: { params: Promise<{ domain: string }> }) {
  const { domain: raw } = await params;
  const parsed = DomainIdSchema.safeParse(raw);
  if (!parsed.success) notFound();
  const domain: DomainId = parsed.data;
  const d = DOMAINS.find((x) => x.id === domain)!;
  const content = SYSTEM_CONTENT[domain];
  const catalog = getCatalog();
  const names = new Map(getEntities().map((e) => [e.id, e.name]));
  const inds = catalog.indicators.filter((i) => i.domain === domain);
  const featured = inds.find((i) => i.id === content.featured && i.available) ?? inds.find((i) => i.available && i.featured) ?? inds.find((i) => i.available);
  const art = featured ? getIndicatorArtifact(featured.id) : null;
  const year = featured ? defaultYear(featured) : null;
  const ranked = art && year !== null ? rank(Object.keys(art.series).filter((id) => id !== "agg-world").map((id) => ({ id, value: valueAt(art.years, art.series[id], year) }))) : [];
  const med = median(ranked.map((r) => r.value));
  const world = art && year !== null ? valueAt(art.years, art.series["agg-world"], year) : null;

  return (
    <>
      <PageHeader eyebrow="Intelligence domain" title={d.name} lead={d.tagline} crumbs={[{ href: "/", label: "Home" }, { href: "/systems/", label: "Systems" }, { label: d.name }]} actions={featured ? <Link href={`/explore/?i=${featured.id}`} className="btn btn-primary btn-sm">Open in explorer</Link> : undefined} />
      <Container className="space-y-16 py-10">
        <section className="grid gap-10 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)]" aria-labelledby="about-sys">
          <div className="prose-t max-w-none">
            <h2 id="about-sys" className="!mt-0">
              How this system works
            </h2>
            {content.intro.map((p, i) => (
              <p key={i}>{p}</p>
            ))}
          </div>
          <dl className="space-y-4">
            {content.distinctions.map((x) => (
              <div key={x.term} className="border-l-2 border-blue/60 pl-4">
                <dt className="text-sm font-medium text-ink">{x.term}</dt>
                <dd className="mt-1 text-sm leading-relaxed text-ink-3">{x.text}</dd>
              </div>
            ))}
          </dl>
        </section>

        {featured && art && year !== null ? (
          <section aria-labelledby="dist">
            <p className="eyebrow mb-2">Global distribution · {year}</p>
            <h2 id="dist" className="text-xl font-semibold">
              {featured.name}
            </h2>
            <p className="mt-1 max-w-3xl text-sm text-ink-3">
              {ranked.length} countries with an observation in {year}.{med !== null && ` Median country: ${fmt(featured)(med)}.`}
              {world !== null && ` World (source aggregate): ${fmt(featured)(world)}.`} {featured.definition}
            </p>
            <div className="mt-6 grid gap-8 xl:grid-cols-[minmax(0,7fr)_minmax(0,5fr)]">
              <IndicatorMap indicatorId={featured.id} year={year} palette={featured.palette} scale={featured.scale} midpoint={featured.divergingMidpoint} unit={featured.unit} unitShort={featured.unitShort} precision={featured.precision} title={featured.name} />
              <div>
                <h3 className="eyebrow mb-3">Highest 12 in {year}</h3>
                <RankingBars caption={`Highest values of ${featured.name} in ${year}`} rows={ranked.slice(0, 12).map((r) => ({ id: r.id, label: names.get(r.id) ?? r.id, value: r.value, year, href: `/countries/${r.id}/` }))} format={(v) => fmt(featured)(v)} />
                <h3 className="eyebrow mb-3 mt-8">Lowest 6 in {year}</h3>
                <RankingBars caption={`Lowest values of ${featured.name} in ${year}`} color="var(--pal-muted-slate)" rows={ranked.slice(-6).reverse().map((r) => ({ id: r.id, label: names.get(r.id) ?? r.id, value: r.value, year, href: `/countries/${r.id}/` }))} format={(v) => fmt(featured)(v)} />
                <p className="mt-4 text-xs text-ink-3">Rankings describe values, not performance. Source: {featured.sourceCitation}</p>
              </div>
            </div>
          </section>
        ) : (
          <EmptyState title="No values available in this release">
            The {d.name.toLowerCase()} indicators come from the World Bank World Development Indicators API, which could not be reached from the build environment. The pipeline adapter is implemented (<code>pnpm data:fetch world-bank-wdi</code>); values will appear here once acquisition succeeds. Nothing is estimated in the meantime.
          </EmptyState>
        )}

        {featured && art && content.trendEntities.length > 0 && (
          <section aria-labelledby="trend">
            <h2 id="trend" className="text-xl font-semibold">
              Historical trends
            </h2>
            <p className="mt-1 text-sm text-ink-3">{featured.shortName}, selected countries{art.series["agg-world"] ? " and the world aggregate" : ""}, {art.years[0]}–{art.years[art.years.length - 1]}.</p>
            <div className="mt-4">
              <LineChart
                title={`${featured.name}, selected countries`}
                unit={featured.unit}
                years={art.years}
                log={featured.scale === "log"}
                valueFormat={{ precision: featured.precision, unitShort: featured.unitShort }}
                series={content.trendEntities.filter((id) => art.series[id]).map((id, k) => ({ id, label: names.get(id) ?? id, color: CATEGORICAL[k], dash: DASHES[k], values: art.series[id] }))}
              />
            </div>
            <Link href={`/compare/?c=${content.trendEntities.filter((e) => e !== "agg-world").slice(0, 4).join(",")}&i=${featured.id}`} className="btn btn-secondary btn-sm mt-2">
              Compare these countries
            </Link>
          </section>
        )}

        <section aria-labelledby="dir">
          <h2 id="dir" className="text-xl font-semibold">
            Indicator directory
          </h2>
          <div className="mt-4 overflow-x-auto rounded-lg border border-line">
            <table className="data-table">
              <thead>
                <tr>
                  <th scope="col">Indicator</th>
                  <th scope="col">Unit</th>
                  <th scope="col">Source</th>
                  <th scope="col" className="num">
                    Countries
                  </th>
                  <th scope="col" className="num">
                    Years
                  </th>
                  <th scope="col">
                    <span className="sr-only">Actions</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {inds.map((i) => (
                  <tr key={i.id}>
                    <th scope="row" className="font-normal text-ink">
                      {i.name}
                      {!i.available && <span className="ml-2 text-xs text-amber">pending acquisition</span>}
                    </th>
                    <td className="text-ink-3">{i.unit}</td>
                    <td className="text-ink-3">{catalog.sources.find((s) => s.id === i.sourceId)?.organization}</td>
                    <td className="num">{i.coverage.countries || "—"}</td>
                    <td className="num text-ink-3">{i.coverage.firstYear ? `${i.coverage.firstYear}–${i.coverage.lastYear}` : "—"}</td>
                    <td className="whitespace-nowrap text-right">
                      <Link href={`/data/?q=${encodeURIComponent(i.id)}`} className="btn btn-ghost btn-sm">
                        Metadata
                      </Link>
                      {i.available && (
                        <Link href={`/explore/?i=${i.id}`} className="btn btn-ghost btn-sm">
                          Map
                        </Link>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <section className="grid gap-8 md:grid-cols-2" aria-label="Related and methodology">
          <div>
            <h2 className="eyebrow mb-3">Related systems</h2>
            <ul className="flex flex-wrap gap-2">
              {content.related.map((r) => (
                <li key={r}>
                  <Link href={`/systems/${r}/`} className="btn btn-secondary btn-sm">
                    {domainName(r)}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
          <div>
            <h2 className="eyebrow mb-3">Methodology</h2>
            <Notice>
              Values are shown as published by each source, with missing observations left blank. Read the{" "}
              <Link href="/methodology/" className="link">
                methodology and limitations
              </Link>{" "}
              before drawing conclusions.
            </Notice>
          </div>
        </section>
      </Container>
    </>
  );
}
