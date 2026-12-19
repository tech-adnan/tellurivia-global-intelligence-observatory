"use client";
import Link from "next/link";
import { useCallback, useMemo, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import type { Catalog, Entity } from "@/lib/data/schemas";
import { loadCatalog, loadEntities, loadIndicator } from "@/lib/data/client";
import { useAsync } from "@/lib/data/use-data";
import { parseCompareState, serializeCompareState, type CompareState } from "@/lib/url-state";
import { CATEGORICAL, DASHES } from "@/lib/scales";
import { fmt } from "@/lib/indicators";
import { latest, valueAt } from "@/lib/series";
import { statusFor } from "@/lib/status";
import { DOMAINS } from "@/lib/data/indicator-registry";
import { csvWithMetadata, downloadText, safeFilename } from "@/lib/csv";
import { brand } from "@/config/brand";
import { LineChart } from "@/components/charts/LineChart";
import { SeriesTable } from "@/components/charts/DataTable";
import { CountrySearch } from "@/components/ui/CountrySearch";
import { ErrorState, LoadingBlock, Notice, StatusBadge } from "@/components/ui/States";

const DEFAULT_ENTITIES = ["ind", "chn", "idn", "jpn"];
const DEFAULT_IND = "environment.co2_per_capita";

export const PRESETS = [
  { label: "India and Asian G20 peers", ids: ["ind", "chn", "idn", "jpn"], note: "Asian members of the G20." },
  { label: "Largest EU economies", ids: ["deu", "fra", "ita", "esp"], note: "Four EU member states." },
  { label: "USMCA partners", ids: ["usa", "can", "mex"], note: "Parties to the USMCA." },
  { label: "Nordic countries", ids: ["nor", "swe", "dnk", "fin"], note: "Geographic grouping." },
  { label: "Mercosur founders", ids: ["arg", "bra", "pry", "ury"], note: "Founding state parties." },
];

export function CompareWorkspace() {
  const base = useAsync(async (s) => ({ catalog: await loadCatalog(s), entities: await loadEntities(s) }), []);
  if (base.status === "error") return <ErrorState title="Comparison data failed to load" detail={base.error.message} onRetry={base.retry} />;
  if (base.status === "loading") return <LoadingBlock label="Loading comparison" className="h-96" />;
  return <Inner {...base.data} />;
}

function Inner({ catalog, entities }: { catalog: Catalog; entities: Entity[] }) {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const available = useMemo(() => catalog.indicators.filter((i) => i.available), [catalog]);
  const names = useMemo(() => new Map(entities.map((e) => [e.id, e.name])), [entities]);
  const ctx = useMemo(
    () => ({ indicatorIds: new Set(available.map((i) => i.id)), entityIds: new Set(entities.filter((e) => e.kind !== "aggregate").map((e) => e.id)), overlayIds: new Set<string>(), yearRange: catalog.release.yearRange, defaultIndicator: DEFAULT_IND, defaultEntities: DEFAULT_ENTITIES }),
    [available, entities, catalog],
  );
  const { state, issues } = useMemo(() => parseCompareState(new URLSearchParams(params.toString()), ctx), [params, ctx]);
  const set = useCallback((p: Partial<CompareState>) => router.replace(`${pathname}${serializeCompareState({ ...state, ...p })}`, { scroll: false }), [router, pathname, state]);
  const meta = available.find((i) => i.id === state.indicator)!;
  const format = useMemo(() => fmt(meta), [meta]);
  const art = useAsync((s) => loadIndicator(state.indicator, s), [state.indicator]);
  const [copied, setCopied] = useState(false);

  const perCapitaPartner = available.find((i) => i.perCapitaOf === meta.id) ?? (meta.perCapitaOf ? available.find((i) => i.id === meta.perCapitaOf) : undefined);

  const commonYear = useMemo(() => {
    if (art.status !== "ready") return null;
    const { years, series } = art.data;
    for (let i = years.length - 1; i >= 0; i--) if (state.entities.every((e) => series[e]?.[i] != null)) return years[i];
    return null;
  }, [art.status, art.data, state.entities]);
  const year = state.mode === "common" ? state.year ?? commonYear : null;

  const lines = useMemo(
    () => (art.status === "ready" ? state.entities.map((id, k) => ({ id, label: names.get(id) ?? id, color: CATEGORICAL[k], dash: DASHES[k], values: art.data.series[id] ?? art.data.years.map(() => null) })) : []),
    [art.status, art.data, state.entities, names],
  );

  const snapshot = useMemo(() => {
    if (art.status !== "ready") return [];
    return state.entities.map((id, k) => {
      const s = art.data.series[id];
      const p = year !== null ? (valueAt(art.data.years, s, year) !== null ? { year, value: valueAt(art.data.years, s, year)! } : null) : latest(art.data.years, s);
      return { id, k, point: p };
    });
  }, [art.status, art.data, state.entities, year]);
  const maxAbs = Math.max(1, ...snapshot.map((r) => Math.abs(r.point?.value ?? 0)));

  const exportCsv = () => {
    if (art.status !== "ready") return;
    const rows: unknown[][] = [];
    for (const id of state.entities) art.data.years.forEach((y, i) => {
      const v = art.data.series[id]?.[i];
      if (v != null) rows.push([id, names.get(id), y, v, meta.unit, statusFor(meta, y, v).status]);
    });
    downloadText(
      `${brand.exportFilePrefix}-compare-${safeFilename(meta.id)}-${catalog.release.releaseId}.csv`,
      csvWithMetadata({ product: brand.fullName, indicator: `${meta.name} (${meta.id})`, unit: meta.unit, source: meta.sourceCitation, release: catalog.release.releaseId, exported: new Date().toISOString() }, ["entity_id", "entity_name", "year", "value", "unit", "status"], rows),
    );
  };

  return (
    <div className="space-y-8">
      {issues.length > 0 && <Notice tone="caution">{issues.join(" ")}</Notice>}
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        <div>
          <span className="label">Countries ({state.entities.length}/4)</span>
          <ul className="flex flex-wrap gap-2" aria-label="Selected countries">
            {state.entities.map((id, k) => (
              <li key={id} className="flex items-center gap-2 rounded-md border border-line bg-raised py-1 pl-2.5 pr-1 text-sm">
                <svg width="18" height="6" aria-hidden="true">
                  <line x1="0" x2="18" y1="3" y2="3" stroke={CATEGORICAL[k]} strokeWidth="2.5" strokeDasharray={DASHES[k]} />
                </svg>
                {names.get(id)}
                <button type="button" className="btn btn-ghost btn-sm !min-h-7 !px-1.5" aria-label={`Remove ${names.get(id)}`} disabled={state.entities.length <= 1} onClick={() => set({ entities: state.entities.filter((e) => e !== id), year: null })}>
                  ×
                </button>
              </li>
            ))}
          </ul>
          {state.entities.length < 4 && (
            <div className="mt-3 max-w-sm">
              <CountrySearch entities={entities.filter((e) => !state.entities.includes(e.id))} onSelect={(e) => set({ entities: [...state.entities, e.id], year: null })} label="Add a country" placeholder="Add a country…" />
            </div>
          )}
          {state.entities.length < 2 && <p className="mt-2 text-xs text-amber">Add at least one more country to compare.</p>}
          <div className="mt-4">
            <span className="label">Presets</span>
            <div className="flex flex-wrap gap-1.5">
              {PRESETS.map((p) => (
                <button key={p.label} type="button" className="btn btn-secondary btn-sm" title={p.note} onClick={() => set({ entities: p.ids, year: null })}>
                  {p.label}
                </button>
              ))}
            </div>
          </div>
        </div>
        <div className="space-y-4">
          <div>
            <label htmlFor="cmp-ind" className="label">
              Indicator
            </label>
            <select id="cmp-ind" className="field" value={meta.id} onChange={(e) => set({ indicator: e.target.value, year: null })}>
              {DOMAINS.map((d) => {
                const opts = available.filter((i) => i.domain === d.id);
                return opts.length ? (
                  <optgroup key={d.id} label={d.name}>
                    {opts.map((i) => (
                      <option key={i.id} value={i.id}>
                        {i.name}
                      </option>
                    ))}
                  </optgroup>
                ) : null;
              })}
            </select>
            {perCapitaPartner && (
              <button type="button" className="link mt-2 text-xs" onClick={() => set({ indicator: perCapitaPartner.id, year: null })}>
                Switch to {perCapitaPartner.perCapitaOf ? "per-capita" : "absolute"}: {perCapitaPartner.shortName}
              </button>
            )}
          </div>
          <fieldset>
            <legend className="label">Snapshot mode</legend>
            <div className="flex flex-wrap gap-1">
              <button type="button" className="btn btn-secondary btn-sm" aria-pressed={state.mode === "latest"} onClick={() => set({ mode: "latest", year: null })}>
                Latest available (per country)
              </button>
              <button type="button" className="btn btn-secondary btn-sm" aria-pressed={state.mode === "common"} onClick={() => set({ mode: "common" })}>
                Common year
              </button>
              {state.mode === "common" && art.status === "ready" && (
                <select aria-label="Common year" className="field !w-28" value={year ?? ""} onChange={(e) => set({ year: Number(e.target.value) })}>
                  {[...art.data.years].reverse().map((y) => (
                    <option key={y} value={y}>
                      {y}
                    </option>
                  ))}
                </select>
              )}
            </div>
            <p className="mt-2 text-xs text-ink-3">
              {state.mode === "latest" ? "Each country's most recent observation; years may differ and are shown beside each value." : commonYear ? `Latest year with data for all selected: ${commonYear}.` : "No single year has data for all selected countries."}
            </p>
          </fieldset>
          <div className="flex gap-2">
            <button type="button" className="btn btn-secondary btn-sm" onClick={exportCsv}>
              Export CSV
            </button>
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={async () => {
                await navigator.clipboard.writeText(window.location.href).catch(() => undefined);
                setCopied(true);
                setTimeout(() => setCopied(false), 2000);
              }}
            >
              {copied ? "Link copied" : "Copy share link"}
            </button>
          </div>
        </div>
      </div>

      {art.status === "error" && <ErrorState title="Indicator failed to load" detail={art.error.message} onRetry={art.retry} />}
      {art.status === "loading" && <LoadingBlock className="h-80" />}
      {art.status === "ready" && (
        <>
          <section aria-labelledby="cmp-snap" className="panel p-5">
            <h2 id="cmp-snap" className="text-base font-medium">
              {meta.name}
            </h2>
            <p className="text-xs text-ink-3">{meta.unit}</p>
            <ul className="mt-4 space-y-3">
              {snapshot.map((r) => (
                <li key={r.id} className="grid grid-cols-[7rem_1fr_9rem] items-center gap-3 text-sm sm:grid-cols-[12rem_1fr_12rem]">
                  <span className="truncate text-ink-2">{names.get(r.id)}</span>
                  <span className="h-3 rounded-sm bg-sunken">
                    {r.point && <span className="block h-3 rounded-sm" style={{ width: `${(Math.abs(r.point.value) / maxAbs) * 100}%`, background: CATEGORICAL[r.k] }} />}
                  </span>
                  <span className="tabular text-right text-ink">
                    {r.point ? format(r.point.value) : "No data"} <span className="text-xs text-ink-3">{r.point?.year ?? (year ?? "")}</span>
                  </span>
                </li>
              ))}
            </ul>
          </section>
          <section aria-labelledby="cmp-hist">
            <h2 id="cmp-hist" className="mb-3 text-base font-medium">
              Historical comparison
            </h2>
            <LineChart title={`${meta.name}: ${state.entities.map((e) => names.get(e)).join(", ")}`} unit={meta.unit} years={art.data.years} series={lines} format={format} log={meta.scale === "log"} markYear={year} />
            <SeriesTable years={art.data.years} series={lines} format={format} caption={`${meta.name} by year`} />
          </section>
          <section className="text-xs leading-relaxed text-ink-3">
            <p>
              <strong className="font-medium text-ink-2">Source:</strong> {meta.sourceCitation}
            </p>
            {[...meta.comparability, ...meta.limitations].map((t, i) => (
              <p key={i}>• {t}</p>
            ))}
            <p className="mt-2">
              Status for the latest values:{" "}
              {snapshot.map((r) => r.point && (
                <span key={r.id} className="mr-2 inline-flex items-center gap-1">
                  {names.get(r.id)} <StatusBadge status={statusFor(meta, r.point.year, r.point.value).status} />
                </span>
              ))}
            </p>
            <p className="mt-2">
              <Link className="link" href={`/data/?q=${encodeURIComponent(meta.id)}`}>
                Full indicator metadata
              </Link>
            </p>
          </section>
        </>
      )}
    </div>
  );
}
