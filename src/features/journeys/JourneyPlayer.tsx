"use client";
import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import type { Catalog, Entity, IndicatorSeriesArtifact, Institution, Membership } from "@/lib/data/schemas";
import type { Chapter, Journey } from "@/content/journeys";
import { loadCatalog, loadEntities, loadIndicator, loadInstitutions } from "@/lib/data/client";
import { useAsync } from "@/lib/data/use-data";
import { CATEGORICAL, DASHES, computeDomain, makeColorScale } from "@/lib/scales";
import { defaultYear, fmt, activeMembers } from "@/lib/indicators";
import { latest, rank, valueAt } from "@/lib/series";
import { useReducedMotion } from "@/lib/hooks";
import { ChoroplethMap } from "@/components/maps/ChoroplethMap";
import { ColorLegend } from "@/components/charts/Legend";
import { LineChart } from "@/components/charts/LineChart";
import { ErrorState, LoadingBlock, Notice } from "@/components/ui/States";

const MIX_FIELDS = [
  ["energy.coal_share_elec", "Coal", "#8a6d4b"],
  ["energy.gas_share_elec", "Gas", "#e9b66d"],
  ["energy.oil_share_elec", "Oil", "#c792ea"],
  ["energy.nuclear_share_elec", "Nuclear", "#a7b4c6"],
  ["energy.hydro_share_elec", "Hydro", "#4f9dff"],
  ["energy.wind_share_elec", "Wind", "#49d6cb"],
  ["energy.solar_share_elec", "Solar", "#f2d29a"],
  ["energy.other_renewables_share_elec", "Bio & other", "#7fbf8e"],
] as const;
const INST_COLORS = ["#49d6cb", "#4f9dff", "#e9b66d", "#c792ea"];

function neededIndicators(j: Journey): string[] {
  const s = new Set<string>();
  for (const c of j.chapters) {
    const v = c.visual;
    if (v.kind === "map" || v.kind === "lines") s.add(v.indicator);
    if (v.kind === "pair") v.indicators.forEach((i) => s.add(i));
    if (v.kind === "mix") MIX_FIELDS.forEach(([i]) => s.add(i));
  }
  return [...s];
}

export function JourneyPlayer({ journey }: { journey: Journey }) {
  const data = useAsync(async (s) => {
    const ids = neededIndicators(journey);
    const [catalog, entities, inst, ...arts] = await Promise.all([loadCatalog(s), loadEntities(s), loadInstitutions(s), ...ids.map((id) => loadIndicator(id, s))]);
    return { catalog: catalog as Catalog, entities: entities as Entity[], inst: inst as { institutions: Institution[]; memberships: Membership[] }, arts: Object.fromEntries(ids.map((id, i) => [id, arts[i] as IndicatorSeriesArtifact])) };
  }, [journey.slug]);
  const [idx, setIdx] = useState(0);
  const [reading, setReading] = useState(false);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const firstRender = useRef(true);
  useEffect(() => {
    if (firstRender.current) {
      firstRender.current = false;
      return;
    }
    headingRef.current?.focus();
  }, [idx]);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement).closest("input, select, textarea") || reading) return;
      if (e.key === "ArrowRight") setIdx((i) => Math.min(journey.chapters.length - 1, i + 1));
      if (e.key === "ArrowLeft") setIdx((i) => Math.max(0, i - 1));
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [journey.chapters.length, reading]);

  if (data.status === "error") return <ErrorState title="Journey data failed to load" detail={data.error.message} onRetry={data.retry} />;
  if (data.status === "loading") return <LoadingBlock className="h-[70vh]" />;
  const ch = journey.chapters[idx];

  return (
    <div>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <nav aria-label="Chapters">
          <ol className="flex flex-wrap gap-1">
            {journey.chapters.map((c, i) => (
              <li key={c.id}>
                <button type="button" className="btn btn-secondary btn-sm" aria-current={!reading && i === idx ? "step" : undefined} aria-pressed={!reading && i === idx} onClick={() => (setReading(false), setIdx(i))}>
                  <span className="tabular text-ink-3">{i + 1}</span> <span className="hidden sm:inline">{c.title}</span>
                </button>
              </li>
            ))}
          </ol>
        </nav>
        <button type="button" className="btn btn-ghost btn-sm" aria-pressed={reading} onClick={() => setReading((r) => !r)}>
          {reading ? "Interactive mode" : "Reading mode"}
        </button>
      </div>
      <div className="mb-8 h-1 rounded-full bg-raised" role="progressbar" aria-label="Journey progress" aria-valuemin={1} aria-valuemax={journey.chapters.length} aria-valuenow={idx + 1}>
        <div className="h-1 rounded-full bg-blue transition-[width] duration-300" style={{ width: reading ? "100%" : `${((idx + 1) / journey.chapters.length) * 100}%` }} />
      </div>

      {reading ? (
        <article className="prose-t mx-auto max-w-3xl">
          {journey.chapters.map((c, i) => (
            <section key={c.id}>
              <h2>
                {i + 1}. {c.title}
              </h2>
              {c.body.map((p, k) => (
                <p key={k}>{p}</p>
              ))}
              <Facts chapter={c} d={data.data} />
              {c.takeaway && <p className="text-sm text-ink-3">{c.takeaway}</p>}
            </section>
          ))}
        </article>
      ) : (
        <div className="grid gap-10 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
          <div>
            <p className="eyebrow mb-2">
              Chapter {idx + 1} of {journey.chapters.length}
            </p>
            <h2 ref={headingRef} tabIndex={-1} className="text-2xl font-semibold tracking-tight outline-none">
              {ch.title}
            </h2>
            <div className="prose-t mt-4">
              {ch.body.map((p, k) => (
                <p key={k}>{p}</p>
              ))}
            </div>
            <Facts chapter={ch} d={data.data} />
            {ch.takeaway && <p className="mt-4 text-sm text-ink-3">{ch.takeaway}</p>}
            <div className="mt-8 flex gap-2">
              <button type="button" className="btn btn-secondary" disabled={idx === 0} onClick={() => setIdx(idx - 1)}>
                Previous
              </button>
              {idx < journey.chapters.length - 1 ? (
                <button type="button" className="btn btn-primary" onClick={() => setIdx(idx + 1)}>
                  Next chapter
                </button>
              ) : (
                <Link href="/journeys/" className="btn btn-primary">
                  All journeys
                </Link>
              )}
            </div>
            <p className="mt-3 text-xs text-ink-3">Tip: use ← → to move between chapters.</p>
          </div>
          <div aria-live="polite">
            <Visual chapter={ch} d={data.data} />
          </div>
        </div>
      )}
    </div>
  );
}

type D = { catalog: Catalog; entities: Entity[]; inst: { institutions: Institution[]; memberships: Membership[] }; arts: Record<string, IndicatorSeriesArtifact> };

function useNames(d: D) {
  return useMemo(() => new Map(d.entities.map((e) => [e.id, e.name])), [d.entities]);
}

/** Auto-computed, sourced facts for a chapter — the only numbers in the narrative. */
function Facts({ chapter, d }: { chapter: Chapter; d: D }) {
  const names = useNames(d);
  const v = chapter.visual;
  const meta = (id: string) => d.catalog.indicators.find((i) => i.id === id)!;
  if (v.kind === "map") {
    const m = meta(v.indicator);
    const a = d.arts[v.indicator];
    const y = defaultYear(m)!;
    const r = rank(Object.keys(a.series).filter((id) => id !== "agg-world").map((id) => ({ id, value: valueAt(a.years, a.series[id], y) })));
    const w = valueAt(a.years, a.series["agg-world"], y);
    const f = fmt(m);
    return (
      <FactBox source={m.sourceCitation}>
        <li>
          {m.shortName}, {y}: {r.length} countries observed.
        </li>
        <li>
          Highest: {r.slice(0, 3).map((x) => `${names.get(x.id)} (${f(x.value)})`).join(", ")}.
        </li>
        <li>
          Lowest: {r.slice(-3).reverse().map((x) => `${names.get(x.id)} (${f(x.value)})`).join(", ")}.
        </li>
        {w !== null && <li>World (source aggregate): {f(w)}.</li>}
      </FactBox>
    );
  }
  if (v.kind === "lines") {
    const m = meta(v.indicator);
    const a = d.arts[v.indicator];
    const f = fmt(m);
    return (
      <FactBox source={m.sourceCitation}>
        {v.entities.map((id) => {
          const s = a.series[id];
          const first = s ? s.findIndex((x) => x !== null) : -1;
          const l = latest(a.years, s);
          return (
            <li key={id}>
              {names.get(id)}: {first >= 0 ? `${f(s![first])} (${a.years[first]})` : "no data"}
              {l && first >= 0 && a.years[first] !== l.year ? ` → ${f(l.value)} (${l.year})` : ""}
            </li>
          );
        })}
      </FactBox>
    );
  }
  if (v.kind === "pair") {
    const [m1, m2] = v.indicators.map(meta);
    const [a1, a2] = v.indicators.map((i) => d.arts[i]);
    return (
      <FactBox source={`${m1.sourceCitation}`}>
        {v.entities.map((id) => {
          let y: number | null = null;
          for (let i = a1.years.length - 1; i >= 0; i--) if (a1.series[id]?.[i] != null && a2.series[id]?.[a2.years.indexOf(a1.years[i])] != null) { y = a1.years[i]; break; }
          if (y === null) return <li key={id}>{names.get(id)}: no common year.</li>;
          const t = valueAt(a1.years, a1.series[id], y)!;
          const c = valueAt(a2.years, a2.series[id], y)!;
          return (
            <li key={id}>
              {names.get(id)} ({y}): territorial {fmt(m1)(t)}, consumption {fmt(m2)(c)} — consumption is {c >= t ? "higher" : "lower"} by {((Math.abs(c - t) / t) * 100).toFixed(0)}%.
            </li>
          );
        })}
      </FactBox>
    );
  }
  if (v.kind === "mix") return <p className="mt-4 text-xs text-ink-3">Shares of electricity generation in each country&apos;s latest year with a complete reported mix. Source: Ember via Our World in Data.</p>;
  if (v.kind === "members") {
    const y = d.catalog.release.yearRange[1];
    return (
      <FactBox source="Official member pages of each institution (TELLURIVIA register)">
        {v.institutions.map((iid) => {
          const inst = d.inst.institutions.find((i) => i.id === iid)!;
          return (
            <li key={iid}>
              {inst.shortName}: {activeMembers(d.inst.memberships, iid, y).size} members in {y}.
            </li>
          );
        })}
      </FactBox>
    );
  }
  return null;
}

function FactBox({ children, source }: { children: React.ReactNode; source: string }) {
  return (
    <div className="mt-5 rounded-md border border-line bg-sunken p-4">
      <p className="eyebrow mb-2">From the data</p>
      <ul className="space-y-1 text-sm text-ink-2">{children}</ul>
      <p className="mt-3 text-xs text-ink-3">Source: {source}</p>
    </div>
  );
}

function useRotation(target: [number, number]) {
  const reduced = useReducedMotion();
  const [tLng, tLat] = target;
  const [rot, setRot] = useState<[number, number]>(target);
  const cur = useRef(rot);
  useEffect(() => {
    if (reduced) {
      cur.current = [tLng, tLat];
      return;
    }
    const from = cur.current;
    const dLng = ((((tLng - from[0]) % 360) + 540) % 360) - 180; // shortest way round (antimeridian)
    const t0 = performance.now();
    let raf = 0;
    const tick = (now: number) => {
      const k = Math.min(1, (now - t0) / 900);
      const e = 1 - Math.pow(1 - k, 3);
      const next: [number, number] = [from[0] + dLng * e, from[1] + (tLat - from[1]) * e];
      cur.current = next;
      setRot(next);
      if (k < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [tLng, tLat, reduced]);
  // With reduced motion the view jumps straight to the target.
  return reduced ? target : rot;
}

function Visual({ chapter, d }: { chapter: Chapter; d: D }) {
  const names = useNames(d);
  const v = chapter.visual;
  const focus: [number, number] = v.kind === "map" || v.kind === "members" ? v.focus : [0, 20];
  const rot = useRotation(focus);
  if (v.kind === "map") {
    const m = d.catalog.indicators.find((i) => i.id === v.indicator)!;
    const a = d.arts[v.indicator];
    const y = defaultYear(m)!;
    const { domain, clamped } = computeDomain(a, { log: m.scale === "log", excludeIds: ["agg-world"] });
    const sc = makeColorScale({ palette: m.palette, scale: m.scale, domain, midpoint: m.divergingMidpoint, clamped });
    const f = fmt(m);
    return (
      <figure>
        <div className="mx-auto max-w-[560px]">
          <ChoroplethMap rotate={rot} fill={(id) => sc.color(id ? valueAt(a.years, a.series[id], y) : null)} label={(id, n) => `${(id && names.get(id)) || n}: ${f(id ? valueAt(a.years, a.series[id], y) : null)}`} ariaLabel={`${m.name} in ${y}, orthographic view`} />
        </div>
        <figcaption className="mt-3">
          <ColorLegend scale={sc} unit={`${m.unit} · ${y}`} title={m.name} />
          <Link href={`/explore/?i=${m.id}&y=${y}`} className="link mt-2 inline-block text-xs">
            Explore this layer on the globe
          </Link>
        </figcaption>
      </figure>
    );
  }
  if (v.kind === "lines") {
    const m = d.catalog.indicators.find((i) => i.id === v.indicator)!;
    const a = d.arts[v.indicator];
    return <LineChart title={m.name} unit={m.unit} years={a.years} format={fmt(m)} log={m.scale === "log"} series={v.entities.map((id, k) => ({ id, label: names.get(id) ?? id, color: CATEGORICAL[k], dash: DASHES[k], values: a.series[id] ?? a.years.map(() => null) }))} />;
  }
  if (v.kind === "pair") {
    const [a1, a2] = v.indicators.map((i) => d.arts[i]);
    const rows = v.entities.map((id) => {
      for (let i = a1.years.length - 1; i >= 0; i--) {
        const t = a1.series[id]?.[i];
        const c = a2.series[id]?.[a2.years.indexOf(a1.years[i])];
        if (t != null && c != null) return { id, y: a1.years[i], t, c };
      }
      return { id, y: null, t: null, c: null };
    });
    const max = Math.max(1, ...rows.flatMap((r) => [r.t ?? 0, r.c ?? 0]));
    return (
      <figure>
        <ul className="space-y-4">
          {rows.map((r) => (
            <li key={r.id}>
              <p className="mb-1 text-sm text-ink">
                {names.get(r.id)} <span className="tabular text-xs text-ink-3">{r.y ?? "no common year"}</span>
              </p>
              {r.y !== null && (
                <div className="space-y-1">
                  <Bar label="Territorial" value={r.t!} max={max} color="var(--pal-intelligence-blue)" />
                  <Bar label="Consumption" value={r.c!} max={max} color="var(--pal-data-amber)" pattern />
                </div>
              )}
            </li>
          ))}
        </ul>
        <figcaption className="mt-4 text-xs text-ink-3">Million tonnes CO₂. Blue: territorial (production). Amber, hatched: consumption-based (modelled).</figcaption>
      </figure>
    );
  }
  if (v.kind === "mix") {
    return (
      <figure>
        <ul className="space-y-3">
          {v.entities.map((id) => {
            const years = d.arts[MIX_FIELDS[0][0]].years;
            let yi = -1;
            for (let i = years.length - 1; i >= 0; i--) if (MIX_FIELDS.every(([f]) => d.arts[f].series[id]?.[i] != null)) { yi = i; break; }
            if (yi < 0) return <li key={id} className="text-sm text-ink-3">{names.get(id)}: no complete mix.</li>;
            const parts = MIX_FIELDS.map(([f, label, color]) => ({ label, color, v: d.arts[f].series[id]![yi]! }));
            return (
              <li key={id}>
                <p className="mb-1 text-sm text-ink">
                  {names.get(id)} <span className="tabular text-xs text-ink-3">{years[yi]}</span>
                </p>
                <div className="flex h-5 overflow-hidden rounded-sm" role="img" aria-label={`${names.get(id)} ${years[yi]}: ${parts.filter((p) => p.v >= 0.5).map((p) => `${p.label} ${p.v.toFixed(1)}%`).join(", ")}`}>
                  {parts.map((p) => (p.v > 0 ? <span key={p.label} style={{ width: `${p.v}%`, background: p.color }} title={`${p.label}: ${p.v.toFixed(1)}%`} /> : null))}
                </div>
              </li>
            );
          })}
        </ul>
        <figcaption className="mt-4 flex flex-wrap gap-x-4 gap-y-1 text-xs text-ink-3">
          {MIX_FIELDS.map(([, label, color]) => (
            <span key={label} className="flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-sm" style={{ background: color }} aria-hidden="true" />
              {label}
            </span>
          ))}
        </figcaption>
      </figure>
    );
  }
  if (v.kind === "members") {
    const y = d.catalog.release.yearRange[1];
    const sets = v.institutions.map((i) => activeMembers(d.inst.memberships, i, y));
    const colorOf = (id: string | null) => {
      if (!id) return "#1a2433";
      const k = sets.findIndex((s) => s.has(id));
      return k < 0 ? "#1a2433" : INST_COLORS[k];
    };
    return (
      <figure>
        <div className="mx-auto max-w-[560px]">
          <ChoroplethMap rotate={rot} fill={colorOf} label={(id, n) => `${(id && names.get(id)) || n}${id ? sets.map((s, k) => (s.has(id) ? ` · ${d.inst.institutions.find((i) => i.id === v.institutions[k])?.shortName}` : "")).join("") : ""}`} ariaLabel={`Members of ${v.institutions.join(", ")} in ${y}`} />
        </div>
        <figcaption className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-xs text-ink-3">
          {v.institutions.map((i, k) => (
            <span key={i} className="flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-sm" style={{ background: INST_COLORS[k] }} aria-hidden="true" />
              {d.inst.institutions.find((x) => x.id === i)?.shortName}
            </span>
          ))}
          <span>Membership as of {y}.</span>
        </figcaption>
      </figure>
    );
  }
  return (
    <Notice tone="caution">
      This chapter describes a data limitation of the current release. See the{" "}
      <Link href="/data/" className="link">
        data catalog
      </Link>{" "}
      for acquisition status.
    </Notice>
  );
}

function Bar({ label, value, max, color, pattern = false }: { label: string; value: number; max: number; color: string; pattern?: boolean }) {
  return (
    <div className="grid grid-cols-[6.5rem_1fr_5rem] items-center gap-2 text-xs">
      <span className="text-ink-3">{label}</span>
      <span className="h-3 rounded-sm bg-sunken">
        <span className="block h-3 rounded-sm" style={{ width: `${(value / max) * 100}%`, background: pattern ? `repeating-linear-gradient(45deg, ${color}, ${color} 4px, #b08a50 4px, #b08a50 6px)` : color }} />
      </span>
      <span className="tabular text-right text-ink">{value.toLocaleString("en-US", { maximumFractionDigits: 0 })}</span>
    </div>
  );
}
