"use client";
import Link from "next/link";
import { useMemo } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import type { Entity, Institution, Membership } from "@/lib/data/schemas";
import { activeMembers } from "@/lib/indicators";
import { ChoroplethMap } from "@/components/maps/ChoroplethMap";
import { CountrySearch } from "@/components/ui/CountrySearch";

interface Props {
  entities: Entity[];
  institutions: Institution[];
  memberships: Membership[];
  maxYear: number;
}

/**
 * Country-centric institutional relationship explorer (Directive §24). Memberships are a
 * separate relationship type — never a numeric trade edge — and nothing is inferred about
 * alliance, hostility or influence.
 */
export function RelationshipsWorkspace({ entities, institutions, memberships, maxYear }: Props) {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const names = useMemo(() => new Map(entities.map((e) => [e.id, e.name])), [entities]);
  const rawC = params.get("c");
  const country = rawC && names.has(rawC) ? rawC : "ind";
  const rawI = params.get("inst");
  const yearParam = Number(params.get("y"));
  const year = Number.isInteger(yearParam) && yearParam >= 1958 && yearParam <= maxYear ? yearParam : maxYear;
  const mine = memberships.filter((m) => m.entityId === country && m.since <= year && (m.until === null || m.until > year));
  const inst = rawI && institutions.some((i) => i.id === rawI) ? rawI : mine[0]?.institutionId ?? null;
  const members = useMemo(() => (inst ? activeMembers(memberships, inst, year) : new Set<string>()), [inst, memberships, year]);
  const update = (p: Record<string, string | null>) => {
    const q = new URLSearchParams(params.toString());
    for (const [k, v] of Object.entries(p)) {
      if (v === null) q.delete(k);
      else q.set(k, v);
    }
    router.replace(`${pathname}?${q.toString()}`, { scroll: false });
  };

  const shared = useMemo(() => {
    const myInst = new Set(mine.map((m) => m.institutionId));
    const counts = new Map<string, string[]>();
    for (const m of memberships) {
      if (m.entityId === country || !myInst.has(m.institutionId) || m.since > year || (m.until !== null && m.until <= year)) continue;
      counts.set(m.entityId, [...(counts.get(m.entityId) ?? []), m.institutionId]);
    }
    return [...counts.entries()].sort((a, b) => b[1].length - a[1].length || (names.get(a[0]) ?? "").localeCompare(names.get(b[0]) ?? ""));
  }, [mine, memberships, country, year, names]);
  const instInfo = institutions.find((i) => i.id === inst);

  return (
    <div className="space-y-10">
      <div className="grid gap-4 md:grid-cols-[1fr_1fr_1fr]">
        <div>
          <span className="label">Focus country</span>
          <p className="mb-2 text-lg font-medium text-ink">{names.get(country)}</p>
          <CountrySearch entities={entities} onSelect={(e) => update({ c: e.id, inst: null })} compact label="Change focus country" placeholder="Change country…" />
        </div>
        <div>
          <label htmlFor="rel-inst" className="label">
            Institution
          </label>
          <select id="rel-inst" className="field" value={inst ?? ""} onChange={(e) => update({ inst: e.target.value || null })}>
            {!inst && <option value="">Choose…</option>}
            {institutions.map((i) => (
              <option key={i.id} value={i.id}>
                {i.shortName} — {i.name}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor="rel-year" className="label">
            As of year <span className="tabular text-ink">{year}</span>
          </label>
          <input id="rel-year" type="range" min={1958} max={maxYear} value={year} onChange={(e) => update({ y: e.target.value })} className="w-full" />
        </div>
      </div>

      <div className="grid gap-10 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)]">
        <section aria-labelledby="rel-map">
          <h2 id="rel-map" className="text-base font-medium">
            {instInfo ? `${instInfo.shortName} members in ${year} (${members.size})` : "Select an institution"}
          </h2>
          <div className="mt-3">
            <ChoroplethMap
              fill={(id) => (id === country ? "#4f9dff" : id && members.has(id) ? "#49d6cb" : "#1a2433")}
              selected={country}
              label={(id, n) => `${(id && names.get(id)) || n}${id && members.has(id) ? ` — ${instInfo?.shortName} member` : ""}`}
              ariaLabel={`Map: ${names.get(country)} highlighted in blue; ${instInfo?.shortName ?? ""} members in ${year} in teal.`}
              onSelect={(id) => update({ c: id, inst: inst })}
            />
          </div>
          <div className="mt-3 flex flex-wrap gap-4 text-xs text-ink-3">
            <span className="flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-sm bg-blue" aria-hidden="true" /> Focus country
            </span>
            <span className="flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-sm bg-teal" aria-hidden="true" /> Member
            </span>
            <span>Select a country on the map to change focus.</span>
          </div>
          {instInfo && (
            <p className="mt-3 text-sm leading-relaxed text-ink-3">
              {instInfo.description}{" "}
              <a className="link" href={instInfo.sourceUrl} rel="noopener noreferrer">
                Official source
              </a>{" "}
              · reviewed {instInfo.reviewedAt}
            </p>
          )}
        </section>
        <section aria-labelledby="rel-list" className="space-y-8">
          <div>
            <h2 id="rel-list" className="text-base font-medium">
              {names.get(country)}: memberships in {year}
            </h2>
            {mine.length ? (
              <ul className="mt-3 divide-y divide-line rounded-lg border border-line">
                {mine.map((m) => {
                  const i = institutions.find((x) => x.id === m.institutionId)!;
                  return (
                    <li key={m.institutionId}>
                      <button type="button" className="flex w-full items-center justify-between gap-3 px-4 py-3 text-left text-sm hover:bg-raised aria-pressed:bg-raised" aria-pressed={inst === i.id} onClick={() => update({ inst: i.id })}>
                        <span className="text-ink">{i.name}</span>
                        <span className="tabular text-xs text-ink-3">since {m.since}</span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            ) : (
              <p className="mt-3 text-sm text-ink-3">No memberships in the curated register for {year}. The register covers nine institutions and is not exhaustive.</p>
            )}
          </div>
          {shared.length > 0 && (
            <div>
              <h3 className="text-sm font-medium text-ink">Countries sharing these memberships</h3>
              <p className="mt-1 text-xs text-ink-3">Count of shared memberships among the register&apos;s institutions. A factual tally, not a measure of closeness or alignment.</p>
              <div className="mt-3 max-h-80 overflow-auto rounded-lg border border-line">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th scope="col">Country</th>
                      <th scope="col">Shared institutions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {shared.map(([id, list]) => (
                      <tr key={id}>
                        <th scope="row" className="font-normal">
                          <Link href={`/countries/${id}/`} className="text-ink-2 hover:text-ink">
                            {names.get(id)}
                          </Link>
                        </th>
                        <td className="text-ink-3">{list.map((x) => institutions.find((i) => i.id === x)?.shortName).join(", ")}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
