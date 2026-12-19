import { Suspense } from "react";
import Link from "next/link";
import { buildMetadata } from "@/lib/metadata";
import { getCatalog, getEntities, getInstitutions } from "@/lib/data/server";
import { PageHeader, Container } from "@/components/layout/PageHeader";
import { RelationshipsWorkspace } from "@/features/relationships/RelationshipsWorkspace";
import { LoadingBlock, Notice } from "@/components/ui/States";
import { COMTRADE_REPORTERS } from "../../../scripts/data/comtrade-scope";

export const metadata = buildMetadata({ title: "International relationships", description: "Explore documented institutional memberships and the coverage status of bilateral trade data.", path: "/relationships/" });

export default function RelationshipsPage() {
  const catalog = getCatalog();
  const { institutions, memberships } = getInstitutions();
  const entities = getEntities().filter((e) => e.kind !== "aggregate");
  const names = new Map(entities.map((e) => [e.iso3, e.name]));
  const comtrade = catalog.sources.find((s) => s.id === "un-comtrade")!;
  return (
    <>
      <PageHeader
        eyebrow="International relationships"
        title="Relationships between countries"
        lead="Two relationship types are kept strictly separate: documented institutional memberships (available) and bilateral trade flows (coverage status below). Neither is used to infer alliance, hostility or influence."
        crumbs={[{ href: "/", label: "Home" }, { label: "Relationships" }]}
      />
      <Container className="space-y-16 py-10">
        <section aria-labelledby="inst-h">
          <h2 id="inst-h" className="mb-6 text-xl font-semibold">
            Institutional memberships
          </h2>
          <Suspense fallback={<LoadingBlock className="h-96" />}>
            <RelationshipsWorkspace entities={entities} institutions={institutions} memberships={memberships} maxYear={catalog.release.yearRange[1]} />
          </Suspense>
        </section>
        <section aria-labelledby="trade-h" className="max-w-4xl">
          <h2 id="trade-h" className="text-xl font-semibold">
            Bilateral trade flows — coverage disclosure
          </h2>
          <div className="mt-4">
            <Notice tone="caution">
              <strong className="font-medium text-ink">No bilateral flows are published in release {catalog.release.releaseId}.</strong> Acquisition status: <span className="tabular">{comtrade.acquisition.status}</span>. {comtrade.acquisition.detail}
            </Notice>
          </div>
          <div className="prose-t mt-6">
            <p>
              The bilateral adapter targets the UN Comtrade API (annual, HS classification, commodity <code>TOTAL</code>, export and import flows) for a documented subset of {COMTRADE_REPORTERS.length} reporters:{" "}
              {COMTRADE_REPORTERS.map((r) => names.get(r.iso3) ?? r.iso3).join(", ")}. When ingested, the workspace will show inbound and outbound flows by partner with reporter/partner direction preserved, FOB/CIF valuation labelled, and mirror-report discrepancies disclosed — never summing both sides of the same transaction.
            </p>
            <p>
              Redistribution conditions for Comtrade data must be confirmed before publication. To enable it, allow network access to <code>comtradeapi.un.org</code> (optionally with a subscription key in <code>TELLURIVIA_COMTRADE_KEY</code>) and run <code>pnpm data:fetch un-comtrade &amp;&amp; pnpm data:build</code>.
            </p>
            <p>
              Meanwhile, trade-linked evidence is available through <Link href="/systems/trade/">emissions embedded in trade</Link> and the trade-agreement memberships above.
            </p>
          </div>
        </section>
      </Container>
    </>
  );
}
