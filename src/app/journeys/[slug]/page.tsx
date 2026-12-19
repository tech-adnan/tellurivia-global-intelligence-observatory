import Link from "next/link";
import { notFound } from "next/navigation";
import { buildMetadata } from "@/lib/metadata";
import { PageHeader, Container } from "@/components/layout/PageHeader";
import { JOURNEYS } from "@/content/journeys";
import { JourneyPlayer } from "@/features/journeys/JourneyPlayer";
import { formatDate } from "@/lib/format";

export const dynamicParams = false;
export function generateStaticParams() {
  return JOURNEYS.map((j) => ({ slug: j.slug }));
}
export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const j = JOURNEYS.find((x) => x.slug === slug);
  return buildMetadata({ title: j?.title ?? "Journey", description: j?.summary, path: `/journeys/${slug}/` });
}

export default async function JourneyPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const j = JOURNEYS.find((x) => x.slug === slug);
  if (!j) notFound();
  return (
    <>
      <PageHeader eyebrow="Guided journey" title={j.title} lead={j.summary} crumbs={[{ href: "/", label: "Home" }, { href: "/journeys/", label: "Journeys" }, { label: j.title }]} />
      <Container className="py-10">
        <JourneyPlayer journey={j} />
        <footer className="mt-16 grid gap-6 border-t border-line pt-6 text-xs text-ink-3 md:grid-cols-2">
          <p>
            TELLURIVIA editorial · published {formatDate(j.published)} · revised {formatDate(j.revised)}. Narrative text is educational and makes no causal claims beyond those stated.
          </p>
          <ul className="flex flex-wrap gap-3 md:justify-end">
            {j.related.map((r) => (
              <li key={r.href}>
                <Link href={r.href} className="link">
                  {r.label}
                </Link>
              </li>
            ))}
          </ul>
        </footer>
      </Container>
    </>
  );
}
