import Link from "next/link";
import { notFound } from "next/navigation";
import { buildMetadata } from "@/lib/metadata";
import { PageHeader, Container } from "@/components/layout/PageHeader";
import { INSIGHTS } from "@/content/insights";
import { formatDate } from "@/lib/format";
import { getCatalog } from "@/lib/data/server";

export const dynamicParams = false;
export function generateStaticParams() {
  return INSIGHTS.map((i) => ({ slug: i.slug }));
}
export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const i = INSIGHTS.find((x) => x.slug === slug);
  return buildMetadata({ title: i?.title ?? "Insight", description: i?.summary, path: `/insights/${slug}/` });
}

export default async function InsightPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const ins = INSIGHTS.find((x) => x.slug === slug);
  if (!ins) notFound();
  const { body, methodology, limitations, citations } = ins.render();
  const cat = getCatalog();
  return (
    <>
      <PageHeader eyebrow="Research insight" title={ins.title} lead={ins.summary} crumbs={[{ href: "/", label: "Home" }, { href: "/insights/", label: "Insights" }, { label: "Article" }]} />
      <Container className="py-10">
        <article className="mx-auto max-w-3xl">
          <p className="mb-8 text-xs text-ink-3">
            By TELLURIVIA editorial · Published {formatDate(ins.published)} · Revised {formatDate(ins.revised)} · Data release <span className="tabular">{cat.release.releaseId}</span>
          </p>
          <div className="prose-t">{body}</div>
          <section className="mt-12 rounded-lg border border-line p-6" aria-labelledby="meth">
            <h2 id="meth" className="eyebrow mb-3">
              Methodology
            </h2>
            <ul className="list-disc space-y-1 pl-5 text-sm text-ink-2">
              {methodology.map((m, i) => (
                <li key={i}>{m}</li>
              ))}
            </ul>
            <h2 className="eyebrow mb-3 mt-6">Limitations</h2>
            <ul className="list-disc space-y-1 pl-5 text-sm text-ink-2">
              {limitations.map((m, i) => (
                <li key={i}>{m}</li>
              ))}
            </ul>
            <h2 className="eyebrow mb-3 mt-6">Citations</h2>
            <ol className="list-decimal space-y-1 pl-5 text-sm">
              {citations.map((c) => (
                <li key={c.url}>
                  <a className="link" href={c.url} rel="noopener noreferrer">
                    {c.label}
                  </a>
                </li>
              ))}
            </ol>
            <p className="mt-6 text-xs text-ink-3">
              Indicators used:{" "}
              {ins.indicators.map((id, k) => (
                <span key={id}>
                  {k > 0 && ", "}
                  <Link className="link" href={`/data/?q=${encodeURIComponent(id)}`}>
                    {id}
                  </Link>
                </span>
              ))}
              . Correlation in time is not evidence of causation.
            </p>
          </section>
        </article>
      </Container>
    </>
  );
}
