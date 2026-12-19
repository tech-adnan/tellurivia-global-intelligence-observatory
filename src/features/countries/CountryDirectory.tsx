"use client";
import Link from "next/link";
import { useMemo, useState } from "react";

export interface DirectoryRow {
  id: string;
  name: string;
  iso3: string | null;
  region: string | null;
  subregion: string | null;
  kind: string;
  indicators: number;
}

const PAGE = 60;

export function CountryDirectory({ rows, totalIndicators }: { rows: DirectoryRow[]; totalIndicators: number }) {
  const [q, setQ] = useState("");
  const [region, setRegion] = useState("");
  const [sort, setSort] = useState<"az" | "za" | "data">("az");
  const [withData, setWithData] = useState(false);
  const [page, setPage] = useState(0);
  const regions = useMemo(() => [...new Set(rows.map((r) => r.region).filter(Boolean))].sort() as string[], [rows]);
  const filtered = useMemo(() => {
    const n = q.trim().toLowerCase().normalize("NFD").replace(/\p{Diacritic}/gu, "");
    const out = rows.filter(
      (r) =>
        (!region || r.region === region) &&
        (!withData || r.indicators > 0) &&
        (!n || r.name.toLowerCase().normalize("NFD").replace(/\p{Diacritic}/gu, "").includes(n) || r.iso3?.toLowerCase() === n),
    );
    out.sort((a, b) => (sort === "data" ? b.indicators - a.indicators || a.name.localeCompare(b.name) : sort === "za" ? b.name.localeCompare(a.name) : a.name.localeCompare(b.name)));
    return out;
  }, [rows, q, region, sort, withData]);
  const pages = Math.max(1, Math.ceil(filtered.length / PAGE));
  const cur = Math.min(page, pages - 1);
  const slice = filtered.slice(cur * PAGE, cur * PAGE + PAGE);

  return (
    <div>
      <form role="search" className="grid gap-3 sm:grid-cols-2 lg:grid-cols-[2fr_1fr_1fr_auto]" onSubmit={(e) => e.preventDefault()}>
        <div>
          <label htmlFor="cd-q" className="label">
            Search
          </label>
          <input id="cd-q" type="search" className="field" placeholder="Name or ISO3 code" value={q} onChange={(e) => (setQ(e.target.value), setPage(0))} />
        </div>
        <div>
          <label htmlFor="cd-region" className="label">
            Region
          </label>
          <select id="cd-region" className="field" value={region} onChange={(e) => (setRegion(e.target.value), setPage(0))}>
            <option value="">All regions</option>
            {regions.map((r) => (
              <option key={r}>{r}</option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor="cd-sort" className="label">
            Sort
          </label>
          <select id="cd-sort" className="field" value={sort} onChange={(e) => setSort(e.target.value as typeof sort)}>
            <option value="az">Name A–Z</option>
            <option value="za">Name Z–A</option>
            <option value="data">Most indicators with data</option>
          </select>
        </div>
        <label className="flex items-end gap-2 pb-2 text-sm text-ink-2">
          <input type="checkbox" checked={withData} onChange={(e) => (setWithData(e.target.checked), setPage(0))} className="h-4 w-4 accent-[var(--accent)]" />
          With data only
        </label>
      </form>
      <p className="mt-4 text-sm text-ink-3" aria-live="polite">
        {filtered.length} {filtered.length === 1 ? "entity" : "entities"}
        {pages > 1 && ` · page ${cur + 1} of ${pages}`}
      </p>
      <ul className="mt-4 grid gap-px overflow-hidden rounded-lg border border-line bg-line sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        {slice.map((r) => (
          <li key={r.id} className="bg-space">
            <Link href={`/countries/${r.id}/`} className="flex h-full items-start justify-between gap-3 p-4 hover:bg-raised">
              <span>
                <span className="block text-sm font-medium text-ink">{r.name}</span>
                <span className="mt-0.5 block text-xs text-ink-3">
                  {r.subregion ?? r.region ?? "—"}
                  {r.kind !== "country" && ` · ${r.kind === "disputed" ? "contested status" : r.kind}`}
                </span>
              </span>
              <span className="text-right">
                <span className="tabular block text-xs text-ink-3">{r.iso3 ?? "—"}</span>
                <span className={`tabular mt-0.5 block text-[11px] ${r.indicators ? "text-teal" : "text-ink-3"}`} title={`${r.indicators} of ${totalIndicators} available indicators have data`}>
                  {r.indicators}/{totalIndicators}
                </span>
              </span>
            </Link>
          </li>
        ))}
      </ul>
      {pages > 1 && (
        <nav aria-label="Pagination" className="mt-6 flex items-center justify-center gap-2">
          <button className="btn btn-secondary btn-sm" disabled={cur === 0} onClick={() => setPage(cur - 1)}>
            Previous
          </button>
          {Array.from({ length: pages }, (_, i) => (
            <button key={i} className="btn btn-ghost btn-sm" aria-current={i === cur ? "page" : undefined} aria-pressed={i === cur} onClick={() => setPage(i)}>
              {i + 1}
            </button>
          ))}
          <button className="btn btn-secondary btn-sm" disabled={cur >= pages - 1} onClick={() => setPage(cur + 1)}>
            Next
          </button>
        </nav>
      )}
    </div>
  );
}
