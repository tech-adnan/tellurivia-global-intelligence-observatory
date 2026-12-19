import Link from "next/link";
import { brand } from "@/config/brand";
import { buildMetadata } from "@/lib/metadata";
import { PageHeader, Container } from "@/components/layout/PageHeader";

export const metadata = buildMetadata({ title: "About", description: brand.shortDescription, path: "/about/" });

export default function AboutPage() {
  return (
    <>
      <PageHeader eyebrow="About" title={brand.fullName} lead={brand.shortDescription} crumbs={[{ href: "/", label: "Home" }, { label: "About" }]} />
      <Container className="py-10">
        <article className="prose-t max-w-3xl">
          <p>
            <strong>{brand.name}</strong> (pronounced <em>{brand.pronunciation}</em>) is an independent, nonpartisan, educational observatory. Its name joins <em>tellus</em>, the Latin idea of the Earth, with <em>via</em> — ways, routes and pathways — for the connections that shape the contemporary world.
          </p>
          <h2>Mission</h2>
          <ul>
            <li>Make complex global systems understandable.</li>
            <li>Encourage evidence-based inquiry and comparative research.</li>
            <li>Make credible public data accessible, with its provenance.</li>
            <li>Communicate uncertainty and missing data honestly.</li>
          </ul>
          <h2>What it is not</h2>
          <p>
            Not a news service, trading platform, advocacy site, surveillance tool or forecasting engine. It does not rank nations by trust, threat or influence, and it does not generate content with AI at runtime.
          </p>
          <h2>Who it is for</h2>
          <p>Students, educators, researchers, journalists, analysts and curious readers. No account is required, and no personal data is collected.</p>
          <h2>How it is built</h2>
          <p>
            A statically generated Next.js application with a reproducible TypeScript data pipeline, a three.js globe with an accessible 2D fallback, and open data from the sources listed in the <Link href="/data/">data catalog</Link>. Source code:{" "}
            <a href={brand.repository} rel="noopener noreferrer">
              GitHub
            </a>
            .
          </p>
          <h2>Brand</h2>
          <p>
            {brand.name} is a development brand identity. No trademark registration, legal exclusivity or domain ownership is claimed.
          </p>
        </article>
      </Container>
    </>
  );
}
