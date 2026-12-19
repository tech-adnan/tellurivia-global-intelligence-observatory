import Link from "next/link";
import { brand, releaseChannel } from "@/config/brand";
import { LEGAL_NAV, PRIMARY_NAV, SECONDARY_NAV } from "@/config/navigation";
import { Logo } from "@/components/brand/Logo";
import { getCatalog } from "@/lib/data/server";
import { formatDate } from "@/lib/format";

export function SiteFooter() {
  const { release } = getCatalog();
  return (
    <footer className="mt-24 border-t border-line bg-sunken">
      <div className="mx-auto grid max-w-[1600px] gap-10 px-4 py-12 sm:px-6 md:grid-cols-[1.4fr_1fr_1fr_1fr]">
        <div className="max-w-sm">
          <Link href="/" aria-label={`${brand.name} — home`}>
            <Logo height={20} />
          </Link>
          <p className="mt-4 text-sm leading-relaxed text-ink-3">{brand.shortDescription}</p>
          <p className="mt-4 text-xs leading-relaxed text-ink-3">
            Independent, nonpartisan and educational. Not a forecast, financial advice or policy prescription.
          </p>
        </div>
        <FooterCol title="Observatory" items={PRIMARY_NAV} />
        <FooterCol title="Research" items={SECONDARY_NAV} />
        <div>
          <h2 className="eyebrow mb-3">Data release</h2>
          <dl className="space-y-1 text-xs text-ink-3">
            <div className="flex gap-2">
              <dt>Release</dt>
              <dd className="tabular text-ink-2">{release.releaseId}</dd>
            </div>
            <div className="flex gap-2">
              <dt>Built</dt>
              <dd className="text-ink-2">{formatDate(release.builtAt)}</dd>
            </div>
            <div className="flex gap-2">
              <dt>Channel</dt>
              <dd className="text-ink-2">{releaseChannel}</dd>
            </div>
          </dl>
          <ul className="mt-4 space-y-1 text-sm">
            {LEGAL_NAV.map((i) => (
              <li key={i.href}>
                <Link className="text-ink-3 hover:text-ink" href={i.href}>
                  {i.label}
                </Link>
              </li>
            ))}
            <li>
              <a className="text-ink-3 hover:text-ink" href={brand.repository} rel="noopener noreferrer">
                Source code
              </a>
            </li>
          </ul>
        </div>
      </div>
      <div className="border-t border-line">
        <p className="mx-auto max-w-[1600px] px-4 py-4 text-xs text-ink-3 sm:px-6">
          © {new Date(release.builtAt).getUTCFullYear()} {brand.name}. Data © respective providers under their licences — see{" "}
          <Link href="/data/" className="link">
            sources
          </Link>
          . Boundaries: Natural Earth (public domain); depiction implies no position on disputed territories.
        </p>
      </div>
    </footer>
  );
}

function FooterCol({ title, items }: { title: string; items: readonly { href: string; label: string }[] }) {
  return (
    <nav aria-label={title}>
      <h2 className="eyebrow mb-3">{title}</h2>
      <ul className="space-y-2 text-sm">
        {items.map((i) => (
          <li key={i.href}>
            <Link className="text-ink-2 hover:text-ink" href={i.href}>
              {i.label}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
