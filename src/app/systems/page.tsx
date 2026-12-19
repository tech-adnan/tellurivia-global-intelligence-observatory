import Link from "next/link";
import { buildMetadata } from "@/lib/metadata";
import { getCatalog } from "@/lib/data/server";
import { DOMAINS } from "@/lib/data/indicator-registry";
import { PageHeader, Container } from "@/components/layout/PageHeader";
import { SYSTEM_CONTENT } from "@/content/systems";

export const metadata = buildMetadata({ title: "Intelligence systems", description: "Six intelligence domains: economy, trade, energy, demographics, technology and environment.", path: "/systems/" });

export default function SystemsPage() {
  const catalog = getCatalog();
  return (
    <>
      <PageHeader
        eyebrow="Intelligence domains"
        title="Six systems, one world"
        lead="Each domain explains its own measurement traps before it shows a number. Institutions and international relationships run across all six as a contextual layer — not as a seventh score."
        crumbs={[{ href: "/", label: "Home" }, { label: "Systems" }]}
      />
      <Container className="py-10">
        <ul className="grid gap-px overflow-hidden rounded-lg border border-line bg-line md:grid-cols-2 xl:grid-cols-3">
          {DOMAINS.map((d) => {
            const inds = catalog.indicators.filter((i) => i.domain === d.id);
            const avail = inds.filter((i) => i.available).length;
            return (
              <li key={d.id} className="bg-space">
                <Link href={`/systems/${d.id}/`} className="block h-full p-7 hover:bg-raised">
                  <p className="eyebrow">{d.name}</p>
                  <p className="mt-3 text-lg text-ink">{d.tagline}</p>
                  <p className="mt-3 text-sm leading-relaxed text-ink-3">{SYSTEM_CONTENT[d.id].intro[0]}</p>
                  <p className="mt-5 text-xs">
                    <span className={avail ? "text-teal" : "text-amber"}>{avail} with data</span>
                    <span className="text-ink-3"> · {inds.length} registered</span>
                  </p>
                </Link>
              </li>
            );
          })}
        </ul>
        <section className="mt-12 max-w-3xl" aria-labelledby="xc">
          <h2 id="xc" className="text-lg font-semibold">
            Cross-cutting: institutions and relationships
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-ink-2">
            Documented memberships in organisations such as the EU, OECD, G20 and ASEAN appear on country profiles, as an overlay in the explorer, and in the{" "}
            <Link href="/relationships/" className="link">
              relationships workspace
            </Link>
            . TELLURIVIA does not compute trust, threat or influence scores.
          </p>
        </section>
      </Container>
    </>
  );
}
