import Link from "next/link";
import { buildMetadata } from "@/lib/metadata";
import { PageHeader, Container } from "@/components/layout/PageHeader";
import { INSIGHTS } from "@/content/insights";
import { formatDate } from "@/lib/format";

export const metadata = buildMetadata({ title: "Insights", description: "Concise research notes grounded in the published TELLURIVIA data release.", path: "/insights/" });

export default function InsightsPage() {
  return (
    <>
      <PageHeader eyebrow="Research insights" title="Insights" lead="Short research notes. Every figure is computed from the current data release at build time, with methodology, limitations and citations." crumbs={[{ href: "/", label: "Home" }, { label: "Insights" }]} />
      <Container className="py-10">
        <ul className="divide-y divide-line border-y border-line">
          {INSIGHTS.map((i) => (
            <li key={i.slug}>
              <Link href={`/insights/${i.slug}/`} className="group grid gap-2 py-6 md:grid-cols-[1fr_12rem]">
                <span>
                  <span className="block text-lg font-medium text-ink group-hover:text-blue">{i.title}</span>
                  <span className="mt-1 block text-sm leading-relaxed text-ink-2">{i.summary}</span>
                </span>
                <span className="text-xs text-ink-3 md:text-right">TELLURIVIA editorial · {formatDate(i.published)}</span>
              </Link>
            </li>
          ))}
        </ul>
      </Container>
    </>
  );
}
