import { Suspense } from "react";
import Link from "next/link";
import { readFileSync } from "node:fs";
import path from "node:path";
import { buildMetadata } from "@/lib/metadata";
import { getCatalog } from "@/lib/data/server";
import { PageHeader, Container } from "@/components/layout/PageHeader";
import { DataCatalog } from "@/features/catalog/DataCatalog";
import { LoadingBlock } from "@/components/ui/States";
import { formatDate } from "@/lib/format";
import { DOMAINS } from "@/lib/data/indicator-registry";

export const metadata = buildMetadata({ title: "Data catalog", description: "Searchable registry of indicators and sources with definitions, coverage, licences and downloads.", path: "/data/" });

export default function DataPage() {
  const catalog = getCatalog();
  const { release, sources } = catalog;
  const history = JSON.parse(readFileSync(path.join(process.cwd(), "data/manifests/release-history.json"), "utf8")) as { releaseId: string; builtAt: string; counts: { indicatorsAvailable: number; observations: number } }[];
  return (
    <>
      <PageHeader
        eyebrow="Data observatory"
        title="Data catalog"
        lead={`Release ${release.releaseId}: ${release.counts.indicatorsAvailable} of ${release.counts.indicatorsRegistered} registered indicators have data, ${release.counts.observations.toLocaleString("en-US")} observations, ${release.yearRange[0]}–${release.yearRange[1]}.`}
        crumbs={[{ href: "/", label: "Home" }, { label: "Data" }]}
        actions={
          <Link href="/methodology/" className="btn btn-secondary btn-sm">
            Methodology
          </Link>
        }
      />
      <Container className="space-y-16 py-10">
        <section aria-labelledby="ind-h">
          <h2 id="ind-h" className="mb-4 text-xl font-semibold">
            Indicators
          </h2>
          <Suspense fallback={<LoadingBlock className="h-96" />}>
            <DataCatalog catalog={catalog} />
          </Suspense>
        </section>

        <section aria-labelledby="cov-h">
          <h2 id="cov-h" className="text-xl font-semibold">
            Coverage by domain
          </h2>
          <div className="mt-4 overflow-x-auto rounded-lg border border-line">
            <table className="data-table">
              <thead>
                <tr>
                  <th scope="col">Domain</th>
                  <th scope="col" className="num">
                    Registered
                  </th>
                  <th scope="col" className="num">
                    With data
                  </th>
                  <th scope="col" className="num">
                    Observations
                  </th>
                </tr>
              </thead>
              <tbody>
                {DOMAINS.map((d) => {
                  const inds = catalog.indicators.filter((i) => i.domain === d.id);
                  return (
                    <tr key={d.id}>
                      <th scope="row" className="font-normal">
                        {d.name}
                      </th>
                      <td className="num">{inds.length}</td>
                      <td className="num">{inds.filter((i) => i.available).length}</td>
                      <td className="num">{inds.reduce((a, i) => a + i.coverage.observations, 0).toLocaleString("en-US")}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <p className="mt-2 text-xs text-ink-3">
            A full missingness-by-year report is generated with each release in <code>docs/data/coverage-report.md</code> of the{" "}
            <a className="link" href="https://github.com/tech-adnan/tellurivia-global-intelligence-observatory/blob/release/v1.0/docs/data/coverage-report.md" rel="noopener noreferrer">
              source repository
            </a>
            .
          </p>
        </section>

        <section aria-labelledby="src-h">
          <h2 id="src-h" className="text-xl font-semibold">
            Sources
          </h2>
          <ul className="mt-4 grid gap-4 md:grid-cols-2">
            {sources.map((s) => (
              <li key={s.id} className="panel p-5 text-sm">
                <p className="font-medium text-ink">{s.organization}</p>
                <p className="text-ink-2">{s.dataset}</p>
                <dl className="mt-3 space-y-1 text-xs text-ink-3">
                  <div>
                    <dt className="inline">Licence: </dt>
                    <dd className="inline text-ink-2">{s.license}</dd>
                  </div>
                  <div>
                    <dt className="inline">Access: </dt>
                    <dd className="inline">{s.accessMethod}</dd>
                  </div>
                  <div>
                    <dt className="inline">Acquisition: </dt>
                    <dd className={`inline ${s.acquisition.status === "ingested" ? "text-teal" : "text-amber"}`}>
                      {s.acquisition.status}
                      {s.acquisition.retrievedAt && ` · ${formatDate(s.acquisition.retrievedAt)}`}
                    </dd>
                  </div>
                  {s.acquisition.checksumSha256 && (
                    <div>
                      <dt className="inline">SHA-256: </dt>
                      <dd className="tabular inline break-all">{s.acquisition.checksumSha256.slice(0, 16)}…</dd>
                    </div>
                  )}
                  <div>
                    <dt className="inline">Attribution: </dt>
                    <dd className="inline">{s.attribution}</dd>
                  </div>
                </dl>
                <a className="link mt-3 inline-block text-xs" href={s.url} rel="noopener noreferrer">
                  Source website
                </a>
              </li>
            ))}
          </ul>
        </section>

        <section aria-labelledby="rel-h">
          <h2 id="rel-h" className="text-xl font-semibold">
            Release history
          </h2>
          <table className="data-table mt-4">
            <thead>
              <tr>
                <th scope="col">Release</th>
                <th scope="col">Built</th>
                <th scope="col" className="num">
                  Indicators with data
                </th>
                <th scope="col" className="num">
                  Observations
                </th>
              </tr>
            </thead>
            <tbody>
              {[...history].reverse().map((h) => (
                <tr key={h.releaseId}>
                  <td className="tabular">{h.releaseId}</td>
                  <td>{formatDate(h.builtAt)}</td>
                  <td className="num">{h.counts.indicatorsAvailable}</td>
                  <td className="num">{h.counts.observations.toLocaleString("en-US")}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      </Container>
    </>
  );
}
