"use client";
import dynamic from "next/dynamic";
import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import type { Catalog, Entity, Institution, Membership } from "@/lib/data/schemas";
import { loadCatalog, loadEntities, loadIndicator, loadInstitutions, loadTopology } from "@/lib/data/client";
import { useAsync } from "@/lib/data/use-data";
import { parseExplorerState, serializeExplorerState, type ExplorerState } from "@/lib/url-state";
import { computeDomain, makeColorScale } from "@/lib/scales";
import { activeMembers, defaultYear, DEFAULT_INDICATOR, fmt } from "@/lib/indicators";
import { latest, median, rank, valueAt } from "@/lib/series";
import { statusFor } from "@/lib/status";
import { focusAltitude } from "@/lib/geo/sphere";
import { useMediaQuery, useReducedMotion, useWebGL } from "@/lib/hooks";
import { DOMAINS } from "@/lib/data/indicator-registry";
import { ChoroplethMap, topologyToFeatures } from "@/components/maps/ChoroplethMap";
import type { GlobeArc, GlobeFocus } from "@/components/maps/GlobeView";
import { ColorLegend } from "@/components/charts/Legend";
import { LineChart } from "@/components/charts/LineChart";
import { CountrySearch } from "@/components/ui/CountrySearch";
import { ErrorState, LoadingBlock, Notice, StatusBadge } from "@/components/ui/States";

const GlobeView = dynamic(() => import("@/components/maps/GlobeView"), { ssr: false, loading: () => <div className="absolute inset-0 grid place-items-center text-sm text-ink-3">Initialising 3D Earth…</div> });

export function ExplorerWorkspace() {
  const base = useAsync(async (s) => {
    const [catalog, entities, inst, topo] = await Promise.all([loadCatalog(s), loadEntities(s), loadInstitutions(s), loadTopology("50m", s)]);
    return { catalog, entities, inst, features: topologyToFeatures(topo) };
  }, []);
  if (base.status === "error") return <div className="p-6"><ErrorState title="The observatory data failed to load" detail={base.error.message} onRetry={base.retry} /></div>;
  if (base.status === "loading") return <div className="grid h-[calc(100dvh-3.5rem)] place-items-center"><LoadingBlock label="Loading observatory" className="h-full" /></div>;
  return <Workspace {...base.data} />;
}

function Workspace({ catalog, entities, inst, features }: { catalog: Catalog; entities: Entity[]; inst: { institutions: Institution[]; memberships: Membership[] }; features: ReturnType<typeof topologyToFeatures> }) {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const reducedMotion = useReducedMotion();
  const { support, lowPower } = useWebGL();
  const [glFailure, setGlFailure] = useState<string | null>(null);
  const available = useMemo(() => catalog.indicators.filter((i) => i.available), [catalog]);
  const entityById = useMemo(() => new Map(entities.map((e) => [e.id, e])), [entities]);

  const ctx = useMemo(
    () => ({
      indicatorIds: new Set(available.map((i) => i.id)),
      entityIds: new Set(entities.map((e) => e.id)),
      overlayIds: new Set(inst.institutions.map((i) => i.id)),
      yearRange: catalog.release.yearRange,
      defaultIndicator: DEFAULT_INDICATOR,
    }),
    [available, entities, inst, catalog],
  );
  const { state, issues } = useMemo(() => parseExplorerState(new URLSearchParams(params.toString()), ctx), [params, ctx]);
  const setState = useCallback(
    (patch: Partial<ExplorerState>) => {
      const next = { ...state, ...patch };
      router.replace(`${pathname}${serializeExplorerState(next, DEFAULT_INDICATOR)}`, { scroll: false });
    },
    [state, router, pathname],
  );

  const meta = available.find((i) => i.id === state.indicator)!;
  const artifact = useAsync((s) => loadIndicator(state.indicator, s), [state.indicator]);
  const yearsWithData = useMemo(() => Object.entries(meta.coverage.countriesByYear).filter(([, n]) => n > 0).map(([y]) => Number(y)).sort((a, b) => a - b), [meta]);
  const year = state.year ?? defaultYear(meta) ?? catalog.release.yearRange[1];
  const format = useMemo(() => fmt(meta), [meta]);

  const scale = useMemo(() => {
    if (artifact.status !== "ready") return null;
    const { domain, clamped } = computeDomain(artifact.data, { log: meta.scale === "log", excludeIds: ["agg-world"] });
    return makeColorScale({ palette: meta.palette, scale: meta.scale, domain, midpoint: meta.divergingMidpoint, clamped });
  }, [artifact.status, artifact.data, meta]);

  const valueOf = useCallback((id: string | null) => (id && artifact.status === "ready" ? valueAt(artifact.data.years, artifact.data.series[id], year) : null), [artifact.status, artifact.data, year]);
  const fill = useCallback((id: string | null) => (scale ? scale.color(valueOf(id)) : "#1b2533"), [scale, valueOf]);

  const highlight = useMemo(() => (state.overlay ? activeMembers(inst.memberships, state.overlay, year) : null), [state.overlay, inst, year]);
  const arcs: GlobeArc[] = useMemo(() => {
    if (!highlight || !state.entity || !highlight.has(state.entity)) return [];
    const from = entityById.get(state.entity)?.anchor;
    if (!from) return [];
    return [...highlight]
      .filter((id) => id !== state.entity)
      .map((id) => ({ id, to: entityById.get(id)?.anchor }))
      .filter((x): x is { id: string; to: [number, number] } => !!x.to)
      .slice(0, 40)
      .map((x) => ({ id: x.id, from, to: x.to, color: "rgba(73,214,203,0.75)" }));
  }, [highlight, state.entity, entityById]);

  const selected = state.entity ? entityById.get(state.entity) ?? null : null;
  // A new focus object only when the selection changes, so the globe flies once per selection.
  const focus = useMemo<GlobeFocus | null>(() => (selected?.anchor ? { lng: selected.anchor[0], lat: selected.anchor[1], altitude: focusAltitude(selected.areaKm2) } : null), [selected]);

  const [hover, setHover] = useState<{ id: string | null; name: string | null }>({ id: null, name: null });
  const [playing, setPlaying] = useState(false);
  const [speed, setSpeed] = useState(1);
  const rootRef = useRef<HTMLDivElement>(null);
  const searchRef = useRef<HTMLInputElement>(null);
  const [panelOpen, setPanelOpen] = useState(false);

  // Playback through years that actually have observations; pauses when the tab is hidden.
  useEffect(() => {
    if (!playing) return;
    const idx = yearsWithData.indexOf(year);
    const t = setTimeout(() => {
      if (document.visibilityState !== "visible") return setPlaying(false);
      const next = yearsWithData[idx + 1];
      if (next === undefined) setPlaying(false);
      else setState({ year: next });
    }, 1400 / speed);
    return () => clearTimeout(t);
  }, [playing, year, yearsWithData, speed, setState]);

  const announce = `${meta.shortName}, ${year}${selected ? `. ${selected.name}: ${format(valueOf(selected.id))}` : ""}`;

  // Keyboard shortcuts: "/" search, "[" / "]" step years.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement;
      if (t.closest("input, select, textarea")) return;
      if (e.key === "/") {
        e.preventDefault();
        searchRef.current?.focus();
      } else if (e.key === "[" || e.key === "]") {
        const idx = yearsWithData.indexOf(year);
        const next = yearsWithData[idx + (e.key === "[" ? -1 : 1)];
        if (next !== undefined) setState({ year: next });
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [year, yearsWithData, setState]);

  const mode = support === "unsupported" || glFailure ? "map" : state.mode;
  const domainOf = (id: string) => available.find((i) => i.id === id)?.domain;
  // Domain filter follows the active indicator's domain but can be browsed independently.
  const [domainState, setDomain] = useState<{ value: string; forDomain: string }>({ value: meta.domain, forDomain: meta.domain });
  const domain = domainState.forDomain === meta.domain ? domainState.value : meta.domain;

  const ranking = useMemo(() => {
    if (artifact.status !== "ready") return [];
    return rank(
      Object.keys(artifact.data.series)
        .filter((id) => id !== "agg-world")
        .map((id) => ({ id, value: valueAt(artifact.data.years, artifact.data.series[id], year) })),
    );
  }, [artifact.status, artifact.data, year]);

  const [copied, setCopied] = useState(false);
  const share = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };
  const fullscreen = () => {
    const el = rootRef.current;
    if (!el) return;
    if (document.fullscreenElement) void document.exitFullscreen();
    else void el.requestFullscreen?.();
  };

  const missingYears = useMemo(() => {
    const all: number[] = [];
    for (let y = catalog.release.yearRange[0]; y <= catalog.release.yearRange[1]; y++) all.push(y);
    return all.filter((y) => !yearsWithData.includes(y));
  }, [catalog, yearsWithData]);

  // One instance of the layer controls at a time (sidebar on desktop, drawer below lg) so form ids stay unique.
  const isDesktop = useMediaQuery("(min-width: 1024px)");
  const layerPanel = (
    <div className="space-y-5">
      <div>
        <CountrySearch entities={entities} inputRef={searchRef} onSelect={(e) => setState({ entity: e.id })} label="Find a country (press /)" />
      </div>
      <fieldset>
        <legend className="label">Intelligence domain</legend>
        <div className="grid grid-cols-2 gap-1">
          {DOMAINS.map((d) => {
            const has = available.some((i) => i.domain === d.id);
            return (
              <button key={d.id} type="button" className="btn btn-secondary btn-sm" aria-pressed={domain === d.id} disabled={!has} title={has ? d.tagline : "No indicators available in this release"} onClick={() => setDomain({ value: d.id, forDomain: meta.domain })}>
                {d.name}
              </button>
            );
          })}
        </div>
      </fieldset>
      <div>
        <label htmlFor="ex-indicator" className="label">
          Indicator
        </label>
        <select id="ex-indicator" className="field" value={domainOf(state.indicator) === domain ? state.indicator : ""} onChange={(e) => setState({ indicator: e.target.value, year: null })}>
          {domainOf(state.indicator) !== domain && <option value="">Choose an indicator…</option>}
          {available.filter((i) => i.domain === domain).map((i) => (
            <option key={i.id} value={i.id}>
              {i.shortName}
            </option>
          ))}
        </select>
        <p className="mt-2 text-xs leading-relaxed text-ink-3">{meta.definition}</p>
      </div>
      <div>
        <span className="label">Geographic encoding</span>
        <div className="flex gap-1" role="group" aria-label="View mode">
          <button type="button" className="btn btn-secondary btn-sm flex-1" aria-pressed={mode === "globe"} disabled={support === "unsupported" || !!glFailure} onClick={() => setState({ mode: "globe" })}>
            3D globe
          </button>
          <button type="button" className="btn btn-secondary btn-sm flex-1" aria-pressed={mode === "map"} onClick={() => setState({ mode: "map" })}>
            2D map
          </button>
        </div>
        {(support === "unsupported" || glFailure) && <p className="mt-2 text-xs text-amber">{glFailure ?? "WebGL is unavailable on this device"} — showing the accessible 2D map with the same analytical state.</p>}
      </div>
      <div>
        <label htmlFor="ex-overlay" className="label">
          Relationship overlay
        </label>
        <select id="ex-overlay" className="field" value={state.overlay ?? ""} onChange={(e) => setState({ overlay: e.target.value || null })}>
          <option value="">None</option>
          {inst.institutions.map((i) => (
            <option key={i.id} value={i.id}>
              {i.shortName} membership
            </option>
          ))}
        </select>
        <p className="mt-2 text-xs leading-relaxed text-ink-3">
          Highlights members as of {year}. With a member selected, schematic arcs link it to co-members — shared membership, not trade or transport routes.
          {catalog.release.counts.bilateralFlows === 0 && " Bilateral trade-flow arcs are unavailable in this release (see Relationships)."}
        </p>
      </div>
      <button type="button" className="btn btn-ghost btn-sm w-full" onClick={() => router.replace(pathname, { scroll: false })}>
        Reset visualisation
      </button>
    </div>
  );

  return (
    <div ref={rootRef} className="bg-space">
      <p className="sr-only" aria-live="polite">
        {announce}
      </p>
      {issues.length > 0 && (
        <div className="mx-auto max-w-[1600px] px-4 pt-3 sm:px-6">
          <Notice tone="caution">{issues.join(" ")}</Notice>
        </div>
      )}
      <div className="grid min-h-[calc(100dvh-3.5rem)] grid-cols-1 lg:grid-cols-[300px_minmax(0,1fr)_340px]">
        {/* Layer panel (desktop) */}
        <aside aria-label="Intelligence layers" className="hidden border-r border-line p-5 lg:block">
          <p className="mb-1 text-lg font-semibold">Global explorer</p>
          <p className="mb-5 text-xs text-ink-3">
            Release <span className="tabular">{catalog.release.releaseId}</span> · {available.length} indicators
          </p>
          {isDesktop && layerPanel}
        </aside>

        {/* Viewport */}
        <section aria-label="Geographic viewport" className="relative flex min-h-[62vh] flex-col">
          <div className="flex items-center justify-between gap-2 border-b border-line px-3 py-2 lg:px-4">
            <div className="min-w-0">
              <p className="eyebrow">{DOMAINS.find((d) => d.id === meta.domain)?.name}</p>
              <h2 className="truncate text-sm font-medium text-ink">
                {meta.name} · <span className="tabular">{year}</span>
              </h2>
            </div>
            <div className="flex shrink-0 gap-1">
              <button type="button" className="btn btn-secondary btn-sm lg:hidden" aria-expanded={panelOpen} aria-controls="ex-drawer" onClick={() => setPanelOpen((o) => !o)}>
                Layers
              </button>
              <button type="button" className="btn btn-ghost btn-sm" onClick={share} aria-live="polite">
                {copied ? "Link copied" : "Share"}
              </button>
              <button type="button" className="btn btn-ghost btn-sm hidden sm:inline-flex" onClick={fullscreen}>
                Fullscreen
              </button>
              <Link href="/methodology/" className="btn btn-ghost btn-sm hidden sm:inline-flex">
                Help
              </Link>
            </div>
          </div>
          <div id="ex-drawer" hidden={!panelOpen} className="border-b border-line p-4 lg:hidden">
            {!isDesktop && layerPanel}
          </div>
          <div className="relative min-h-[min(68vh,560px)] flex-1 overflow-hidden lg:min-h-[360px]">
            {artifact.status === "error" && (
              <div className="absolute inset-0 z-10 grid place-items-center p-6">
                <ErrorState title="Indicator data failed to load" detail={artifact.error.message} onRetry={artifact.retry} />
              </div>
            )}
            {mode === "globe" && support === "supported" ? (
              <GlobeView
                features={features}
                fill={fill}
                selected={state.entity}
                highlight={highlight}
                arcs={arcs}
                focus={focus}
                reducedMotion={reducedMotion}
                autoRotate={!state.entity && !reducedMotion}
                lowPower={lowPower}
                onSelect={(id) => setState({ entity: id })}
                onHover={(id, name) => setHover({ id, name })}
                onFailure={(r) => setGlFailure(r)}
                ariaLabel={`Interactive 3D globe showing ${meta.name} in ${year}. Use the country search, data table or 2D map for keyboard access.`}
              />
            ) : mode === "map" ? (
              <div className="absolute inset-0 overflow-auto p-2 sm:p-4">
                <ChoroplethMap
                  resolution="50m"
                  fill={fill}
                  selected={state.entity}
                  highlight={highlight}
                  onSelect={(id) => setState({ entity: id })}
                  label={(id, name) => `${id ? entityById.get(id)?.name ?? name : `${name} (no data entity)`}: ${id ? format(valueOf(id)) : "—"}`}
                  ariaLabel={`World map showing ${meta.name} in ${year}`}
                />
              </div>
            ) : null}
            {hover.id && mode === "globe" && (
              <div className="pointer-events-none absolute left-3 top-3 rounded-md border border-line-strong bg-overlay/95 px-3 py-2 text-xs">
                <span className="text-ink">{entityById.get(hover.id)?.name ?? hover.name}</span>
                <span className="tabular ml-2 text-ink-2">{format(valueOf(hover.id))}</span>
              </div>
            )}
            {scale && (
              <div className="pointer-events-none absolute bottom-3 left-3 right-3 sm:right-auto sm:w-80">
                <div className="pointer-events-auto rounded-md border border-line bg-overlay/90 p-2 backdrop-blur sm:p-3">
                  <ColorLegend scale={scale} unit={meta.unit} compactOnMobile />
                  {state.overlay && <p className="mt-2 text-xs text-teal">Dimmed: not a {inst.institutions.find((i) => i.id === state.overlay)?.shortName} member in {year}.</p>}
                </div>
              </div>
            )}
          </div>
          {/* Temporal controls */}
          <div className="border-t border-line px-3 py-3 lg:px-4" role="group" aria-label="Temporal controls">
            <div className="flex flex-wrap items-center gap-2">
              <button type="button" className="btn btn-secondary btn-sm btn-icon" aria-label="Previous year with data" disabled={yearsWithData.indexOf(year) <= 0} onClick={() => setState({ year: yearsWithData[yearsWithData.indexOf(year) - 1] })}>
                ‹
              </button>
              <button type="button" className="btn btn-secondary btn-sm w-20" aria-pressed={playing} onClick={() => {
                if (!playing && year === yearsWithData[yearsWithData.length - 1]) setState({ year: yearsWithData[0] });
                setPlaying((p) => !p);
              }}>
                {playing ? "Pause" : "Play"}
              </button>
              <button type="button" className="btn btn-secondary btn-sm btn-icon" aria-label="Next year with data" disabled={yearsWithData.indexOf(year) >= yearsWithData.length - 1} onClick={() => setState({ year: yearsWithData[yearsWithData.indexOf(year) + 1] })}>
                ›
              </button>
              <label className="flex min-w-[12rem] flex-1 items-center gap-3">
                <span className="sr-only">Year</span>
                <input
                  type="range"
                  className="w-full"
                  min={yearsWithData[0]}
                  max={yearsWithData[yearsWithData.length - 1]}
                  step={1}
                  value={year}
                  aria-valuetext={`${year}${yearsWithData.includes(year) ? "" : " (no observations)"}`}
                  onChange={(e) => {
                    const y = Number(e.target.value);
                    setPlaying(false);
                    setState({ year: y });
                  }}
                />
                <span className="tabular w-12 text-right text-sm text-ink">{year}</span>
              </label>
              <label className="flex items-center gap-2 text-xs text-ink-3">
                Speed
                <select className="field !min-h-8 !w-20 !py-0 text-xs" value={speed} onChange={(e) => setSpeed(Number(e.target.value))}>
                  <option value={0.5}>0.5×</option>
                  <option value={1}>1×</option>
                  <option value={2}>2×</option>
                </select>
              </label>
            </div>
            <p className="mt-2 text-xs text-ink-3">
              {meta.coverage.countriesByYear[String(year)] ?? 0} countries with data in {year}.{" "}
              {missingYears.length > 0 ? `No observations for ${compressYears(missingYears)}.` : "Observations exist for every year in range."} Colour scale fixed across years for comparability.
            </p>
          </div>
        </section>

        {/* Context panel */}
        <aside aria-label="Context" className="border-t border-line p-5 lg:border-l lg:border-t-0">
          {selected ? (
            <ContextPanel
              entity={selected}
              meta={meta}
              year={year}
              artifact={artifact.status === "ready" ? artifact.data : null}
              ranking={ranking}
              format={format}
              memberships={inst.memberships.filter((m) => m.entityId === selected.id)}
              institutions={inst.institutions}
              onClear={() => setState({ entity: null })}
              onYear={(y) => setState({ year: y })}
            />
          ) : (
            <div className="space-y-4 text-sm text-ink-2">
              <h2 className="text-base font-medium text-ink">Select a country</h2>
              <p className="leading-relaxed">Click or tap a country on the globe or map, or use search. The context panel shows its value, observation year, source and limitations.</p>
              <p className="text-xs text-ink-3">Shortcuts: <kbd className="tabular">/</kbd> search · <kbd className="tabular">[</kbd> <kbd className="tabular">]</kbd> previous/next year.</p>
              <SourceBlock meta={meta} catalog={catalog} />
            </div>
          )}
        </aside>
      </div>

      {/* Equivalent table (accessible alternative to the canvas) */}
      <section aria-labelledby="ex-table" className="mx-auto max-w-[1600px] px-4 py-10 sm:px-6">
        <h2 id="ex-table" className="text-lg font-semibold">
          {meta.shortName} in {year} — all countries
        </h2>
        <p className="mt-1 text-sm text-ink-3">Ranked table with the same values the map encodes. Select a row to focus that country.</p>
        <div className="mt-4 max-h-[28rem] overflow-auto rounded-lg border border-line">
          <table className="data-table">
            <thead>
              <tr>
                <th scope="col">#</th>
                <th scope="col">Country</th>
                <th scope="col" className="num">
                  Value ({meta.unitShort})
                </th>
                <th scope="col">Status</th>
                <th scope="col">
                  <span className="sr-only">Actions</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {ranking.map((r, i) => (
                <tr key={r.id} aria-selected={r.id === state.entity}>
                  <td className="tabular text-ink-3">{i + 1}</td>
                  <th scope="row" className="font-normal text-ink">
                    {entityById.get(r.id)?.name ?? r.id}
                  </th>
                  <td className="num">{format(r.value)}</td>
                  <td>
                    <StatusBadge status={statusFor(meta, year, r.value).status} />
                  </td>
                  <td className="text-right">
                    <button type="button" className="btn btn-ghost btn-sm" onClick={() => { setState({ entity: r.id }); rootRef.current?.scrollIntoView({ behavior: reducedMotion ? "auto" : "smooth" }); }}>
                      Focus
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="mt-2 text-xs text-ink-3">{(meta.coverage.countries - ranking.length).toLocaleString()} countries with data in other years have no observation for {year}; they are shown as “No data”, never as zero.</p>
      </section>
    </div>
  );
}

function ContextPanel({ entity, meta, year, artifact, ranking, format, memberships, institutions, onClear, onYear }: {
  entity: Entity;
  meta: Catalog["indicators"][number];
  year: number;
  artifact: { years: number[]; series: Record<string, (number | null)[]> } | null;
  ranking: { id: string; value: number }[];
  format: (v: number | null) => string;
  memberships: Membership[];
  institutions: Institution[];
  onClear: () => void;
  onYear: (y: number) => void;
}) {
  const s = artifact?.series[entity.id];
  const v = artifact ? valueAt(artifact.years, s, year) : null;
  const lat = artifact ? latest(artifact.years, s) : null;
  const pos = ranking.findIndex((r) => r.id === entity.id);
  const med = median(ranking.map((r) => r.value));
  const world = artifact ? valueAt(artifact.years, artifact.series["agg-world"], year) : null;
  const st = statusFor(meta, year, v);
  return (
    <div className="space-y-5">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="eyebrow">{entity.subregion ?? entity.region ?? "—"}</p>
          <h2 className="text-xl font-semibold text-ink">{entity.name}</h2>
        </div>
        <button type="button" className="btn btn-ghost btn-sm" onClick={onClear} aria-label={`Clear selection of ${entity.name}`}>
          Clear
        </button>
      </div>
      <div>
        <p className="text-xs text-ink-3">{meta.shortName}</p>
        <p className="tabular mt-1 text-3xl text-ink">{format(v)}</p>
        <div className="mt-2 flex flex-wrap items-center gap-2 text-xs text-ink-3">
          <span>
            Observation year <span className="tabular text-ink-2">{year}</span>
          </span>
          <StatusBadge status={st.status} />
        </div>
        {st.note && <p className="mt-2 text-xs text-amber">{st.note}</p>}
        {v === null && lat && (
          <button type="button" className="link mt-2 text-xs" onClick={() => onYear(lat.year)}>
            Latest available: {format(lat.value)} in {lat.year} — view that year
          </button>
        )}
      </div>
      {v !== null && (
        <dl className="grid grid-cols-2 gap-3 text-xs">
          <div className="rounded-md border border-line p-3">
            <dt className="text-ink-3">Rank in {year}</dt>
            <dd className="tabular mt-1 text-ink">
              {pos + 1} of {ranking.length}
            </dd>
          </div>
          <div className="rounded-md border border-line p-3">
            <dt className="text-ink-3">Median country</dt>
            <dd className="tabular mt-1 text-ink">{format(med)}</dd>
          </div>
          {world !== null && (
            <div className="col-span-2 rounded-md border border-line p-3">
              <dt className="text-ink-3">World (source aggregate)</dt>
              <dd className="tabular mt-1 text-ink">{format(world)}</dd>
            </div>
          )}
        </dl>
      )}
      {artifact && s && (
        <LineChart
          title={`${meta.shortName}, ${entity.name}`}
          unit={meta.unit}
          years={artifact.years}
          series={[
            { id: entity.id, label: entity.name, color: "var(--pal-intelligence-blue)", values: s },
            ...(artifact.series["agg-world"] ? [{ id: "w", label: "World", color: "var(--pal-muted-slate)", dash: "4 3", values: artifact.series["agg-world"] }] : []),
          ]}
          format={format}
          height={200}
          compact
          log={meta.scale === "log"}
          markYear={year}
          onYearSelect={onYear}
        />
      )}
      {memberships.length > 0 && (
        <div>
          <h3 className="label">Institutional memberships</h3>
          <ul className="flex flex-wrap gap-1.5">
            {memberships.map((m) => (
              <li key={m.institutionId} className="rounded-sm border border-line px-2 py-0.5 text-xs text-ink-2" title={m.note ?? undefined}>
                {institutions.find((i) => i.id === m.institutionId)?.shortName} <span className="tabular text-ink-3">{m.since}{m.until ? `–${m.until}` : ""}</span>
              </li>
            ))}
          </ul>
        </div>
      )}
      {entity.notes.length > 0 && <p className="text-xs leading-relaxed text-ink-3">{entity.notes.join(" ")}</p>}
      <div className="flex flex-wrap gap-2">
        <Link href={`/countries/${entity.id}/`} className="btn btn-primary btn-sm">
          Full country profile
        </Link>
        <Link href={`/compare/?c=${entity.id}&i=${meta.id}`} className="btn btn-secondary btn-sm">
          Compare
        </Link>
      </div>
      <details className="text-xs">
        <summary className="cursor-pointer text-ink-3 hover:text-ink">Source and limitations</summary>
        <div className="mt-2 space-y-2 leading-relaxed text-ink-3">
          <p>{meta.sourceCitation}</p>
          {[...meta.comparability, ...meta.limitations].map((l, i) => (
            <p key={i}>• {l}</p>
          ))}
          <Link href={`/data/?q=${encodeURIComponent(meta.id)}`} className="link">
            Indicator metadata
          </Link>
        </div>
      </details>
    </div>
  );
}

function SourceBlock({ meta, catalog }: { meta: Catalog["indicators"][number]; catalog: Catalog }) {
  const src = catalog.sources.find((s) => s.id === meta.sourceId);
  return (
    <div className="rounded-md border border-line p-4 text-xs leading-relaxed">
      <p className="eyebrow mb-2">Source</p>
      <p className="text-ink-2">{meta.sourceCitation}</p>
      {src && (
        <p className="mt-2 text-ink-3">
          Via {src.organization} ({src.license}).{" "}
          <a className="link" href={src.url} rel="noopener noreferrer">
            Dataset
          </a>
        </p>
      )}
      <p className="mt-2 text-ink-3">
        Coverage: {meta.coverage.countries} countries, {meta.coverage.firstYear}–{meta.coverage.lastYear}.
      </p>
    </div>
  );
}

function compressYears(ys: number[]): string {
  const out: string[] = [];
  let s = ys[0];
  let p = ys[0];
  for (let i = 1; i <= ys.length; i++) {
    if (ys[i] === p + 1) {
      p = ys[i];
      continue;
    }
    out.push(s === p ? String(s) : `${s}–${p}`);
    s = ys[i];
    p = ys[i];
  }
  return out.join(", ");
}
