import Link from "next/link";
import { buildMetadata } from "@/lib/metadata";
import { PageHeader, Container } from "@/components/layout/PageHeader";
import { JOURNEYS } from "@/content/journeys";
import { formatDate } from "@/lib/format";

export const metadata = buildMetadata({ title: "Guided journeys", description: "Chapter-based interactive narratives on trade, energy and demographic change.", path: "/journeys/" });

export default function JourneysPage() {
  return (
    <>
      <PageHeader eyebrow="Guided intelligence journeys" title="Journeys" lead="Short, chapter-based narratives. The text makes definitional claims; every number on screen is computed from the published data and labelled with its year and source." crumbs={[{ href: "/", label: "Home" }, { label: "Journeys" }]} />
      <Container className="py-10">
        <ul className="grid gap-4 md:grid-cols-3">
          {JOURNEYS.map((j) => (
            <li key={j.slug}>
              <Link href={`/journeys/${j.slug}/`} className="panel block h-full p-6 hover:border-line-strong">
                <p className="eyebrow">{j.chapters.length} chapters</p>
                <h2 className="mt-2 text-lg font-medium text-ink">{j.title}</h2>
                <p className="mt-2 text-sm leading-relaxed text-ink-2">{j.summary}</p>
                <p className="mt-4 text-xs text-ink-3">Revised {formatDate(j.revised)}</p>
              </Link>
            </li>
          ))}
        </ul>
      </Container>
    </>
  );
}
