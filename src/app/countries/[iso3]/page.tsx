import Link from "next/link";
import { notFound } from "next/navigation";
import { buildMetadata } from "@/lib/metadata";
import { getCatalog, getCountryArtifact, getEntities, getEntity, getInstitutions, getProfileEntities } from "@/lib/data/server";
import { DOMAINS } from "@/lib/data/indicator-registry";
import { fmt } from "@/lib/indicators";
import { latest } from "@/lib/series";
import { statusFor } from "@/lib/status";
import { PageHeader, Container } from "@/components/layout/PageHeader";
import { StatusBadge, Notice, EmptyState } from "@/components/ui/States";
import { CountryCharts } from "@/features/countries/CountryCharts";
import { LocatorMap } from "@/features/countries/LocatorMap";
import { CountryJump } from "@/features/countries/CountryJump";
import { JOURNEYS } from "@/content/journeys";

export const dynamicParams = false;

export function generateStaticParams() {
  return getProfileEntities().map((e) => ({ iso3: e.id }));
}

export async function generateMetadata({ params }: { params: Promise<{ iso3: string }> }) {
  const { iso3 } = await params;
  const e = getEntity(iso3);
  return buildMetadata({ title: e ? `${e.name} — country profile` : "Country profile", description: e ? `Economic, energy, demographic and environmental indicators for ${e.name}, with sources and observation years.` : undefined, path: `/countries/${iso3}/` });
}

export default async function CountryPage({ params }: { params: Promise<{ iso3: string }> }) {
  const { iso3 } = await params;
  const entity = getEntity(iso3);
  if (!entity || entity.kind === "aggregate") notFound();
  const catalog = getCatalog();
  const art = getCountryArtifact(entity.id);
  const { institutions, memberships } = getInstitutions();
  const mine = memberships.filter((m) => m.entityId === entity.id);
  const available = catalog.indicators.filter((i) => i.available);
  const withData = available.filter((i) => art?.indicators[i.id]);
  const pending = catalog.indicators.filter((i) => !i.available);
  const peers = getEntities()
    .filter((e) => e.subregion && e.subregion === entity.subregion && e.id !== entity.id && e.kind === "country" && getCountryArtifact(e.id))
    .slice(0, 3);
  const years = art?.years ?? [];
  const lastYears = withData.map((i) => latest(years, art!.indicators[i.id])?.year).filter((y): y is number => !!y);

  return (
    <>
      <PageHeader
        eyebrow={[entity.region, entity.subregion].filter(Boolean).join(" · ") || "Entity"}
        title={entity.name}
        crumbs={[{ href: "/", label: "Home" }, { href: "/countries/", label: "Countries" }, { label: entity.name }]}
        lead={
          <span className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-ink-3">
            {entity.officialName && entity.officialName !== entity.name && <span>{entity.officialName}</span>}
            <span className="tabular">ISO3 {entity.iso3 ?? "— (no ISO 3166 code)"}</span>
            <span>{entity.kind === "country" ? "Sovereign state" : entity.kind === "territory" ? "Territory" : "Contested status"}</span>
            {entity.areaKm2 !== null && <span className="tabular">{entity.areaKm2.toLocaleString("en-US")} km²</span>}
          </span>
        }
        actions={
          <div className="flex w-full flex-wrap items-center gap-2 sm:w-auto">
            <div className="w-full sm:w-64">
              <CountryJump />
            </div>
            <Link href={`/explore/?c=${entity.id}`} className="btn btn-secondary btn-sm">
              Show on globe
            </Link>
            <Link href={`/compare/?c=${[entity.id, ...peers.map((p) => p.id)].join(",")}`} className="btn btn-primary btn-sm">
              Compare with peers
            </Link>
          </div>
        }
      />
      <Container className="grid gap-12 py-10 lg:grid-cols-[minmax(0,8fr)_minmax(0,4fr)]">
        <div className="min-w-0 space-y-14">
          {entity.notes.length > 0 && <Notice tone="caution">{entity.notes.join(" ")}</Notice>}

          <section aria-labelledby="latest">
            <h2 id="latest" className="text-xl font-semibold">
              Latest observations
            </h2>
            <p className="mt-1 text-sm text-ink-3">
              {withData.length} of {available.length} available indicators have data for {entity.name}
              {lastYears.length > 0 && `; latest observation years range from ${Math.min(...lastYears)} to ${Math.max(...lastYears)}`}. Each value shows its own year — they are not a single-year snapshot.
            </p>
            {withData.length === 0 ? (
              <div className="mt-4">
                <EmptyState title="No observations in this release">The sources ingested for this release do not report separate values for {entity.name}. This is common for small territories and entities whose statistics are reported within another country.</EmptyState>
              </div>
            ) : (
              DOMAINS.map((d) => {
                const rows = withData.filter((i) => i.domain === d.id);
                if (!rows.length) return null;
                return (
                  <div key={d.id} className="mt-6">
                    <h3 className="eyebrow mb-2">{d.name}</h3>
                    <div className="overflow-x-auto rounded-lg border border-line">
                      <table className="data-table">
                        <thead>
                          <tr>
                            <th scope="col">Indicator</th>
                            <th scope="col" className="num">
                              Value
                            </th>
                            <th scope="col" className="num">
                              Year
                            </th>
                            <th scope="col">Status</th>
                          </tr>
                        </thead>
                        <tbody>
                          {rows.map((i) => {
                            const l = latest(years, art!.indicators[i.id])!;
                            return (
                              <tr key={i.id}>
                                <th scope="row" className="font-normal">
                                  <Link href={`/data/?q=${encodeURIComponent(i.id)}`} className="text-ink-2 hover:text-ink">
                                    {i.name}
                                  </Link>
                                </th>
                                <td className="num text-ink">{fmt(i)(l.value)}</td>
                                <td className="num text-ink-3">{l.year}</td>
                                <td>
                                  <StatusBadge status={statusFor(i, l.year, l.value).status} />
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  </div>
                );
              })
            )}
          </section>

          {art && withData.length > 0 && (
            <section aria-labelledby="history">
              <h2 id="history" className="mb-4 text-xl font-semibold">
                Historical trends
              </h2>
              <CountryCharts
                entityId={entity.id}
                entityName={entity.name}
                releaseId={catalog.release.releaseId}
              />
            </section>
          )}

          <section aria-labelledby="trade">
            <h2 id="trade" className="text-xl font-semibold">
              Trade partners
            </h2>
            <p className="mt-2 max-w-2xl text-sm leading-relaxed text-ink-3">
              Bilateral trade partner data (UN Comtrade) is not included in this release because the source could not be reached from the build environment. No partners are inferred or estimated.{" "}
              <Link href="/relationships/" className="link">
                Read the coverage note
              </Link>
              .
            </p>
          </section>

          {pending.length > 0 && (
            <details className="text-sm">
              <summary className="cursor-pointer text-ink-3 hover:text-ink">{pending.length} registered indicators are awaiting data acquisition</summary>
              <ul className="mt-3 columns-1 gap-6 text-xs text-ink-3 sm:columns-2">
                {pending.map((i) => (
                  <li key={i.id} className="mb-1">
                    {i.name}
                  </li>
                ))}
              </ul>
            </details>
          )}
        </div>

        <aside className="space-y-10" aria-label="Geographic and institutional context">
          <section aria-labelledby="loc">
            <h2 id="loc" className="eyebrow mb-3">
              Geographic context
            </h2>
            <div className="mx-auto max-w-[320px]">
              <LocatorMap entityId={entity.id} name={entity.name} anchor={entity.anchor} />
            </div>
            {entity.geoFeatureIds.length === 0 && <p className="mt-2 text-xs text-ink-3">No separate polygon at this map scale.</p>}
            <p className="mt-2 text-xs text-ink-3">Boundaries: Natural Earth 1:110m/1:50m. Depiction implies no position on disputed areas.</p>
          </section>
          <section aria-labelledby="inst">
            <h2 id="inst" className="eyebrow mb-3">
              Institutional memberships
            </h2>
            {mine.length ? (
              <ul className="space-y-3">
                {mine.map((m) => {
                  const inst = institutions.find((i) => i.id === m.institutionId)!;
                  return (
                    <li key={m.institutionId} className="border-t border-line pt-3 text-sm">
                      <p className="text-ink">
                        {inst.name} <span className="text-ink-3">({inst.shortName})</span>
                      </p>
                      <p className="tabular mt-0.5 text-xs text-ink-3">
                        {m.until ? `${m.since}–${m.until}` : `Since ${m.since}`}
                      </p>
                      {m.note && <p className="mt-1 text-xs text-ink-3">{m.note}</p>}
                      <a href={inst.sourceUrl} className="link mt-1 inline-block text-xs" rel="noopener noreferrer">
                        Source
                      </a>
                    </li>
                  );
                })}
              </ul>
            ) : (
              <p className="text-sm text-ink-3">No memberships in the curated register (EU, OECD, G7, G20, ASEAN, USMCA, Mercosur, GCC, OPEC). The register is not exhaustive.</p>
            )}
          </section>
          <section aria-labelledby="rel-j">
            <h2 id="rel-j" className="eyebrow mb-3">
              Related journeys
            </h2>
            <ul className="space-y-2 text-sm">
              {JOURNEYS.map((j) => (
                <li key={j.slug}>
                  <Link href={`/journeys/${j.slug}/`} className="link">
                    {j.title}
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        </aside>
      </Container>
    </>
  );
}
