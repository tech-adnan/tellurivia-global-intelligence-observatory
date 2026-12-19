import { brand } from "@/config/brand";
import { buildMetadata } from "@/lib/metadata";
import { PageHeader, Container } from "@/components/layout/PageHeader";

export const metadata = buildMetadata({ title: "Privacy", description: `How ${brand.name} handles data about visitors.`, path: "/privacy/" });

export default function PrivacyPage() {
  return (
    <>
      <PageHeader eyebrow="Legal" title="Privacy" lead="This page describes what the application actually does today." crumbs={[{ href: "/", label: "Home" }, { label: "Privacy" }]} />
      <Container className="py-10">
        <article className="prose-t max-w-3xl">
          <h2>Summary</h2>
          <ul>
            <li>No accounts, no sign-in, no forms that collect personal information.</li>
            <li>No analytics, advertising or tracking scripts, and no third-party cookies.</li>
            <li>All data files and fonts are served from the same site; the application makes no requests to third-party services while you browse.</li>
          </ul>
          <h2>Browser storage</h2>
          <p>
            The application does not write cookies. Exploration state is kept in the page address (URL) so that it can be shared; nothing is stored about you on a server by the application itself.
          </p>
          <h2>Hosting</h2>
          <p>
            The web server that hosts a deployment may keep standard access logs (such as IP address, time and requested page) under its operator&apos;s policy. Those logs are outside the application&apos;s control; consult the deployment operator for details.
          </p>
          <h2>Downloads</h2>
          <p>CSV and JSON exports are generated in your browser from public data files; nothing is uploaded.</p>
          <h2>Changes</h2>
          <p>If optional analytics are ever introduced, this page will be updated first and consent will be requested before any collection.</p>
        </article>
      </Container>
    </>
  );
}
