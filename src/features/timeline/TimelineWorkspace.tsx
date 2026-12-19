"use client";
import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import type { Catalog, Entity } from "@/lib/data/schemas";
import { loadCatalog, loadEntities, loadIndicator } from "@/lib/data/client";
import { useAsync } from "@/lib/data/use-data";
import { CATEGORICAL, DASHES, computeDomain, makeColorScale } from "@/lib/scales";
import { fmt } from "@/lib/indicators";
import { valueAt } from "@/lib/series";
import { DOMAINS } from "@/lib/data/indicator-registry";
import { useReducedMotion } from "@/lib/hooks";
import { LineChart } from "@/components/charts/LineChart";
import { SeriesTable } from "@/components/charts/DataTable";
import { ChoroplethMap } from "@/components/maps/ChoroplethMap";
import { ColorLegend } from "@/components/charts/Legend";
import { CountrySearch } from "@/components/ui/CountrySearch";
import { ErrorState, LoadingBlock } from "@/components/ui/States";
import { ANNOTATIONS } from "@/content/annotations";

const DEF_IND = "energy.renewables_share_elec";
const DEF_ENT = ["agg-world", "chn", "ind", "usa"];

export function TimelineWorkspace() {
  const base = useAsync(async (s) => ({ catalog: await loadCatalog(s), entities: await loadEntities(s) }), []);
  if (base.status === "error") return <ErrorState title="Timeline data failed to load" detail={base.error.message} onRetry={base.retry} />;
  if (base.status === "loading") return <LoadingBlock className="h-96" />;
  return <Inner {...base.data} />;
}

function Inner({ catalog, entities }: { catalog: Catalog; entities: Entity[] }) {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const reduced = useReducedMotion();
  const available = useMemo(() => catalog.indicators.filter((i) => i.available), [catalog]);
  const names = useMemo(() => new Map(entities.map((e) => [e.id, e.name])), [entities]);
  const indId = available.some((i) => i.id === params.get("i")) ? params.get("i")! : DEF_IND;
  const meta = available.find((i) => i.id === indId)!;
  const ents = (params.get("c")?.split(",").filter((c) => names.has(c)).slice(0, 6) ?? DEF_ENT);
  const entsList = ents.length ? ents : DEF_ENT;
  const format = useMemo(() => fmt(meta), [meta]);
  const art = useAsync((s) => loadIndicator(indId, s), [indId]);
  const setQ = useCallback((p: Record<string, string>) => {
    const q = new URLSearchParams(params.toString());
    for (const [k, v] of Object.entries(p)) q.set(k, v);
    router.replace(`${pathname}?${q.toString()}`, { scroll: false });
  }, [params, router, pathname]);

  const obsYears = useMemo(() => Object.entries(meta.coverage.countriesByYear).filter(([, n]) => n > 0).map(([y]) => Number(y)).sort((a, b) => a - b), [meta]);
  const [range, setRange] = useState<[number, number]>([obsYears[0], obsYears[obsYears.length - 1]]);
  const [year, setYear] = useState(obsYears[obsYears.length - 1]);
  // Reset the window and cursor when the indicator changes (state adjusted during render, not in an effect).
  const [rangeFor, setRangeFor] = useState(obsYears);
  if (rangeFor !== obsYears) {
    setRangeFor(obsYears);
    setRange([obsYears[0], obsYears[obsYears.length - 1]]);
    setYear(obsYears[obsYears.length - 1]);
  }
  const [playing, setPlaying] = useState(false);
  const [speed, setSpeed] = useState(1);
  const playYears = obsYears.filter((y) => y >= range[0] && y <= range[1]);

  useEffect(() => {
    if (!playing) return;
    const t = setTimeout(() => {
      if (document.visibilityState !== "visible") return setPlaying(false);
      const i = playYears.indexOf(year);
      if (i < 0 || i >= playYears.length - 1) setPlaying(false);
      else setYear(playYears[i + 1]);
    }, (reduced ? 2000 : 1200) / speed);
    return () => clearTimeout(t);
  }, [playing, year, playYears, speed, reduced]);
  useEffect(() => {
    const onVis = () => document.visibilityState !== "visible" && setPlaying(false);
    document.addEventListener("visibilitychange", onVis);
    return () => document.removeEventListener("visibilitychange", onVis);
  }, []);

  const scale = useMemo(() => {
    if (art.status !== "ready") return null;
    const { domain, clamped } = computeDomain(art.data, { log: meta.scale === "log", excludeIds: ["agg-world"] });
    return makeColorScale({ palette: meta.palette, scale: meta.scale, domain, midpoint: meta.divergingMidpoint, clamped });
  }, [art.status, art.data, meta]);

  const step = (d: -1 | 1) => {
    const i = playYears.indexOf(year);
    const n = playYears[Math.max(0, Math.min(playYears.length - 1, (i < 0 ? 0 : i) + d))];
    if (n !== undefined) setYear(n);
  };
  const notes = ANNOTATIONS.filter((a) => (a.domains as readonly string[]).includes(meta.domain) && a.year >= range[0] && a.year <= range[1]);
  const lines = art.status === "ready" ? entsList.map((id, k) => ({ id, label: names.get(id) ?? id, color: CATEGORICAL[k], dash: DASHES[k], values: art.data.series[id] ?? art.data.years.map(() => null) })) : [];

  return (
    <div className="space-y-8">
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        <div className="xl:col-span-2">
          <label htmlFor="tl-ind" className="label">
            Indicator
          </label>
          <select id="tl-ind" className="field" value={indId} onChange={(e) => setQ({ i: e.target.value })}>
            {DOMAINS.map((d) => {
              const o = available.filter((i) => i.domain === d.id);
              return o.length ? (
                <optgroup key={d.id} label={d.name}>
                  {o.map((i) => (
                    <option key={i.id} value={i.id}>
                      {i.name}
                    </option>
                  ))}
                </optgroup>
              ) : null;
            })}
          </select>
        </div>
        <div>
          <label htmlFor="tl-from" className="label">
            From
          </label>
          <select id="tl-from" className="field" value={range[0]} onChange={(e) => setRange([Math.min(Number(e.target.value), range[1]), range[1]])}>
            {obsYears.map((y) => (
              <option key={y}>{y}</option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor="tl-to" className="label">
            To
          </label>
          <select id="tl-to" className="field" value={range[1]} onChange={(e) => setRange([range[0], Math.max(Number(e.target.value), range[0])])}>
            {obsYears.map((y) => (
              <option key={y}>{y}</option>
            ))}
          </select>
        </div>
      </div>
      <div>
        <span className="label">Entities (up to 6)</span>
        <div className="flex flex-wrap items-center gap-2">
          {entsList.map((id, k) => (
            <span key={id} className="flex items-center gap-2 rounded-md border border-line bg-raised py-1 pl-2.5 pr-1 text-sm">
              <svg width="18" height="6" aria-hidden="true">
                <line x1="0" x2="18" y1="3" y2="3" stroke={CATEGORICAL[k]} strokeWidth="2.5" strokeDasharray={DASHES[k]} />
              </svg>
              {names.get(id)}
              <button type="button" className="btn btn-ghost btn-sm !min-h-7 !px-1.5" aria-label={`Remove ${names.get(id)}`} disabled={entsList.length <= 1} onClick={() => setQ({ c: entsList.filter((x) => x !== id).join(",") })}>
                ×
              </button>
            </span>
          ))}
          {entsList.length < 6 && (
            <div className="w-64">
              <CountrySearch entities={entities.filter((e) => !entsList.includes(e.id))} onSelect={(e) => setQ({ c: [...entsList, e.id].join(",") })} compact label="Add entity" placeholder="Add a country…" />
            </div>
          )}
        </div>
      </div>

      <div className="panel flex flex-wrap items-center gap-2 p-3" role="group" aria-label="Playback controls">
        <button className="btn btn-secondary btn-sm btn-icon" aria-label="Previous observation year" onClick={() => step(-1)}>
          ‹
        </button>
        <button className="btn btn-primary btn-sm w-20" aria-pressed={playing} onClick={() => {
          if (!playing && year >= playYears[playYears.length - 1]) setYear(playYears[0]);
          setPlaying((p) => !p);
        }}>
          {playing ? "Pause" : "Play"}
        </button>
        <button className="btn btn-secondary btn-sm btn-icon" aria-label="Next observation year" onClick={() => step(1)}>
          ›
        </button>
        <label className="flex min-w-[12rem] flex-1 items-center gap-3">
          <span className="sr-only">Current year</span>
          <input type="range" className="w-full" min={range[0]} max={range[1]} value={year} onChange={(e) => (setPlaying(false), setYear(Number(e.target.value)))} aria-valuetext={`${year}${obsYears.includes(year) ? "" : ", no observations"}`} />
        </label>
        <span className="tabular w-14 text-right text-lg text-ink" aria-live="polite">
          {year}
        </span>
        <label className="flex items-center gap-2 text-xs text-ink-3">
          Speed
          <select className="field !min-h-8 !w-20 text-xs" value={speed} onChange={(e) => setSpeed(Number(e.target.value))}>
            <option value={0.5}>0.5×</option>
            <option value={1}>1×</option>
            <option value={2}>2×</option>
          </select>
        </label>
      </div>
      {art.status === "error" && <ErrorState title="Indicator failed to load" detail={art.error.message} onRetry={art.retry} />}
      {art.status === "ready" && (
        <div className="grid gap-8 xl:grid-cols-2">
          <section aria-labelledby="tl-chart">
            <h2 id="tl-chart" className="text-base font-medium">
              {meta.name}
            </h2>
            <p className="mb-3 text-xs text-ink-3">{meta.unit} · select a year on the chart to move the map</p>
            <LineChart title={meta.name} unit={meta.unit} years={art.data.years} series={lines} format={format} log={meta.scale === "log"} markYear={year} yearRange={range} onYearSelect={(y) => (setPlaying(false), setYear(y))} />
            <SeriesTable years={art.data.years} series={lines} format={format} caption={`${meta.name} by year`} />
            {notes.length > 0 && (
              <div className="mt-4">
                <h3 className="eyebrow mb-2">Context (temporal, not causal)</h3>
                <ul className="space-y-1 text-xs text-ink-3">
                  {notes.map((n) => (
                    <li key={n.year}>
                      <button className="tabular mr-2 text-ink-2 hover:text-ink" onClick={() => setYear(n.year)}>
                        {n.year}
                      </button>
                      {n.label} —{" "}
                      <a className="link" href={n.source} rel="noopener noreferrer">
                        source
                      </a>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </section>
          <section aria-labelledby="tl-map">
            <h2 id="tl-map" className="text-base font-medium">
              Global distribution, <span className="tabular">{year}</span>
            </h2>
            <p className="mb-3 text-xs text-ink-3">{meta.coverage.countriesByYear[String(year)] ?? 0} countries observed · colour scale fixed across all years</p>
            {scale && (
              <>
                <ChoroplethMap
                  fill={(id) => scale.color(id ? valueAt(art.data.years, art.data.series[id], year) : null)}
                  label={(id, n) => `${(id && names.get(id)) || n}: ${format(id ? valueAt(art.data.years, art.data.series[id], year) : null)}`}
                  ariaLabel={`${meta.name} in ${year}`}
                />
                <div className="mt-3">
                  <ColorLegend scale={scale} unit={meta.unit} />
                </div>
              </>
            )}
            <p className="mt-4 text-xs text-ink-3">
              Source: {meta.sourceCitation}.{" "}
              <Link className="link" href={`/explore/?i=${meta.id}&y=${year}`}>
                Open this year in the explorer
              </Link>
            </p>
          </section>
        </div>
      )}
    </div>
  );
}
