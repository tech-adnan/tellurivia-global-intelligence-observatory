import Link from "next/link";
import { brand } from "@/config/brand";
import { buildMetadata } from "@/lib/metadata";
import { PageHeader, Container } from "@/components/layout/PageHeader";

export const metadata = buildMetadata({ title: "Terms of use", description: `Terms for using ${brand.name}.`, path: "/terms/" });

export default function TermsPage() {
  return (
    <>
      <PageHeader eyebrow="Legal" title="Terms of use" lead="Plain-language terms for an educational, open-data project." crumbs={[{ href: "/", label: "Home" }, { label: "Terms" }]} />
      <Container className="py-10">
        <article className="prose-t max-w-3xl">
          <h2>Educational purpose</h2>
          <p>
            {brand.name} is provided for education and exploration. It is not financial, investment, legal or policy advice, and it does not forecast geopolitical or economic outcomes. Do not rely on it as the sole basis for decisions.
          </p>
          <h2>Data and accuracy</h2>
          <p>
            Data are reproduced from third-party sources under their licences (see the <Link href="/data/">data catalog</Link>). Sources revise their data; values may be preliminary, modelled or projected as labelled. The project makes reasonable efforts to process data faithfully but provides it &quot;as is&quot;, without warranty of completeness or fitness for a particular purpose.
          </p>
          <h2>Reuse</h2>
          <p>
            When you reuse data downloaded here, follow the original source licence and attribution (for example, CC BY 4.0 for Our World in Data compilations). Boundary data are from Natural Earth (public domain).
          </p>
          <h2>Boundaries and names</h2>
          <p>Maps show de facto boundaries from Natural Earth. Country names and boundaries imply no position on the legal status of any territory.</p>
          <h2>Brand</h2>
          <p>{brand.name} is a development identity; no trademark registration or exclusivity is claimed.</p>
        </article>
      </Container>
    </>
  );
}
