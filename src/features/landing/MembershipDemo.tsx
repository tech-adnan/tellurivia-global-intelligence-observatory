"use client";
import { useMemo, useState } from "react";
import type { Institution, Membership } from "@/lib/data/schemas";
import { ChoroplethMap } from "@/components/maps/ChoroplethMap";
import { activeMembers } from "@/lib/indicators";

/** Interactive relationship demonstration: documented institutional memberships over time. */
export function MembershipDemo({ institutions, memberships, names, maxYear }: { institutions: Institution[]; memberships: Membership[]; names: Record<string, string>; maxYear: number }) {
  const [inst, setInst] = useState(institutions[0]?.id ?? "eu");
  const [year, setYear] = useState(maxYear);
  const members = useMemo(() => activeMembers(memberships, inst, year), [memberships, inst, year]);
  const info = institutions.find((i) => i.id === inst)!;
  const minYear = Math.min(...memberships.filter((m) => m.institutionId === inst).map((m) => m.since));
  return (
    <div className="grid gap-6 lg:grid-cols-[280px_1fr]">
      <div className="space-y-4">
        <div>
          <label htmlFor="md-inst" className="label">
            Institution
          </label>
          <select id="md-inst" className="field" value={inst} onChange={(e) => setInst(e.target.value)}>
            {institutions.map((i) => (
              <option key={i.id} value={i.id}>
                {i.shortName} — {i.name}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor="md-year" className="label">
            Membership as of <span className="tabular text-ink">{year}</span>
          </label>
          <input id="md-year" type="range" min={Math.min(minYear, 1960)} max={maxYear} value={year} onChange={(e) => setYear(Number(e.target.value))} className="w-full" />
        </div>
        <p className="text-sm leading-relaxed text-ink-2">{info.description}</p>
        <p className="text-sm text-ink">
          <span className="tabular text-2xl">{members.size}</span> <span className="text-ink-3">members in {year}</span>
        </p>
        <p className="text-xs text-ink-3">
          Source:{" "}
          <a className="link" href={info.sourceUrl} rel="noopener noreferrer">
            official member page
          </a>{" "}
          · reviewed {info.reviewedAt}
        </p>
      </div>
      <div>
        <ChoroplethMap
          fill={(id) => (id && members.has(id) ? "#49d6cb" : "#1a2433")}
          label={(id, n) => `${(id && names[id]) || n}: ${id && members.has(id) ? `${info.shortName} member` : "not a member"} in ${year}`}
          ariaLabel={`Map of ${info.shortName} members in ${year}: ${[...members].map((m) => names[m] ?? m).join(", ")}`}
        />
        <p className="mt-2 text-xs text-ink-3">Membership is a documented institutional relationship — it is not a measure of trade, alignment or influence.</p>
      </div>
    </div>
  );
}
