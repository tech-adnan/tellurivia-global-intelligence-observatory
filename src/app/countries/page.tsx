import { buildMetadata } from "@/lib/metadata";
import { getCatalog, getCountryArtifact, getProfileEntities } from "@/lib/data/server";
import { PageHeader, Container } from "@/components/layout/PageHeader";
import { CountryDirectory, type DirectoryRow } from "@/features/countries/CountryDirectory";

export const metadata = buildMetadata({ title: "Countries", description: "Directory of country and territory intelligence profiles with data availability.", path: "/countries/" });

export default function CountriesPage() {
  const catalog = getCatalog();
  const total = catalog.indicators.filter((i) => i.available).length;
  const rows: DirectoryRow[] = getProfileEntities().map((e) => {
    const art = getCountryArtifact(e.id);
    return { id: e.id, name: e.name, iso3: e.iso3, region: e.region, subregion: e.subregion, kind: e.kind, indicators: art ? Object.keys(art.indicators).length : 0 };
  });
  return (
    <>
      <PageHeader
        eyebrow="Country intelligence"
        title="Countries and territories"
        lead={`${rows.length} entities from the canonical registry. Each profile shows only what its sources report — with the observation year beside every value.`}
        crumbs={[{ href: "/", label: "Home" }, { label: "Countries" }]}
      />
      <Container className="py-10">
        <CountryDirectory rows={rows} totalIndicators={total} />
        <p className="mt-8 max-w-3xl text-xs leading-relaxed text-ink-3">
          The registry lists sovereign states, dependent territories and entities whose status is contested, using neutral classifications from the mledoze/countries dataset (ODbL). Listing an entity implies no position on its status.
        </p>
      </Container>
    </>
  );
}
