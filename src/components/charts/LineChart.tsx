"use client";
import { useId, useRef, useState } from "react";
import { scaleLinear, scaleLog } from "d3-scale";
import { line } from "d3-shape";
import { contiguousRuns, type Series } from "@/lib/series";
import { formatCompact, formatValue } from "@/lib/format";

export interface LineSeries {
  id: string;
  label: string;
  color: string;
  dash?: string;
  values: Series;
}

interface Props {
  years: number[];
  series: LineSeries[];
  unit: string;
  /** Formatter for client callers. Server components must pass `valueFormat` instead (functions are not serialisable). */
  format?: (v: number | null) => string;
  valueFormat?: { precision: number; unitShort: string };
  title: string;
  height?: number;
  log?: boolean;
  markYear?: number | null;
  yearRange?: [number, number];
  onYearSelect?: (year: number) => void;
  /** Narrow layout for side panels (smaller coordinate space → larger relative text). */
  compact?: boolean;
}

/**
 * Accessible multi-series line chart. Gaps in observations are drawn as breaks (never bridged),
 * isolated observations as dots. Keyboard: focus the chart and use ←/→ to move the readout.
 */
export function LineChart({ years, series, unit, format: formatProp, valueFormat, title, height = 280, log = false, markYear = null, yearRange, onYearSelect, compact = false }: Props) {
  const format = formatProp ?? ((v: number | null) => formatValue(v, valueFormat ?? { precision: 1, unitShort: unit }));
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);
  const ref = useRef<SVGSVGElement>(null);
  const descId = useId();
  const W = compact ? 340 : 720;
  const H = compact ? Math.round(height * 0.85) : height;
  const m = compact ? { t: 10, r: 8, b: 24, l: 44 } : { t: 16, r: 16, b: 28, l: 56 };

  const [y0, y1] = yearRange ?? [years[0], years[years.length - 1]];
  const visIdx = years.map((y, i) => (y >= y0 && y <= y1 ? i : -1)).filter((i) => i >= 0);
  const vals = series.flatMap((s) => visIdx.map((i) => s.values[i]).filter((v): v is number => v !== null && (!log || v > 0)));
  const useLog = log && vals.length > 0 && Math.min(...vals) > 0;

  const x = scaleLinear().domain([y0, y1]).range([m.l, W - m.r]);
  // Scale construction is cheap; recomputed per render rather than memoised on a derived key.
  const y = (() => {
    if (!vals.length) return scaleLinear().domain([0, 1]).range([H - m.b, m.t]);
    const lo = Math.min(...vals);
    const hi = Math.max(...vals);
    if (useLog) return scaleLog().domain([lo, hi === lo ? lo * 10 : hi]).range([H - m.b, m.t]).nice();
    const pad = (hi - lo) * 0.08 || Math.abs(hi) * 0.1 || 1;
    return scaleLinear().domain([Math.min(0, lo) < 0 ? lo - pad : Math.max(0, lo - pad) === 0 ? 0 : lo - pad, hi + pad]).range([H - m.b, m.t]).nice();
  })();

  const ticks = useLog ? (y as ReturnType<typeof scaleLog>).ticks(4).filter((_, i, a) => a.length < 8 || i % 2 === 0) : (y as ReturnType<typeof scaleLinear>).ticks(5);
  const xticks = scaleLinear().domain([y0, y1]).ticks(Math.min(compact ? 4 : 8, y1 - y0)).filter(Number.isInteger);
  const gen = line<{ year: number; value: number }>()
    .x((d) => x(d.year))
    .y((d) => y(d.value));

  const activeIdx = hoverIdx ?? (markYear !== null ? years.indexOf(markYear) : null);
  const activeYear = activeIdx !== null && activeIdx >= 0 ? years[activeIdx] : null;

  const pickIdx = (clientX: number) => {
    const svg = ref.current;
    if (!svg) return;
    const r = svg.getBoundingClientRect();
    const px = ((clientX - r.left) / r.width) * W;
    const yr = Math.round(x.invert(px));
    const clamped = Math.max(y0, Math.min(y1, yr));
    setHoverIdx(years.indexOf(clamped));
  };

  const hasAny = vals.length > 0;

  return (
    <figure className="w-full">
      <svg
        ref={ref}
        viewBox={`0 0 ${W} ${H}`}
        className="h-auto w-full touch-pan-y select-none"
        role="img"
        aria-label={`${title}. ${unit}.`}
        aria-describedby={descId}
        tabIndex={0}
        onPointerMove={(e) => pickIdx(e.clientX)}
        onPointerLeave={() => setHoverIdx(null)}
        onClick={() => activeYear !== null && onYearSelect?.(activeYear)}
        onKeyDown={(e) => {
          const cur = activeIdx ?? visIdx[visIdx.length - 1];
          if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
            e.preventDefault();
            const next = Math.max(visIdx[0], Math.min(visIdx[visIdx.length - 1], cur + (e.key === "ArrowLeft" ? -1 : 1)));
            setHoverIdx(next);
          } else if (e.key === "Enter" && activeYear !== null) onYearSelect?.(activeYear);
          else if (e.key === "Escape") setHoverIdx(null);
        }}
      >
        {ticks.map((t) => (
          <g key={t}>
            <line x1={m.l} x2={W - m.r} y1={y(t)} y2={y(t)} stroke="var(--viz-grid)" />
            <text x={m.l - 8} y={y(t)} dy="0.32em" textAnchor="end" fontSize="11" fill="var(--text-muted)" className="tabular">
              {formatCompact(t, 1)}
            </text>
          </g>
        ))}
        {xticks.map((t) => (
          <text key={t} x={x(t)} y={H - 8} textAnchor="middle" fontSize="11" fill="var(--text-muted)" className="tabular">
            {t}
          </text>
        ))}
        <line x1={m.l} x2={W - m.r} y1={H - m.b} y2={H - m.b} stroke="var(--viz-axis)" />
        {series.map((s) =>
          contiguousRuns(years, s.values)
            .map((run) => run.filter((p) => p.year >= y0 && p.year <= y1 && (!useLog || p.value > 0)))
            .filter((run) => run.length)
            .map((run, k) =>
              run.length === 1 ? (
                <circle key={`${s.id}-${k}`} cx={x(run[0].year)} cy={y(run[0].value)} r={3} fill={s.color} />
              ) : (
                <path key={`${s.id}-${k}`} d={gen(run) ?? ""} fill="none" stroke={s.color} strokeWidth={2} strokeDasharray={s.dash} strokeLinejoin="round" />
              ),
            ),
        )}
        {activeYear !== null && (
          <g pointerEvents="none">
            <line x1={x(activeYear)} x2={x(activeYear)} y1={m.t} y2={H - m.b} stroke="var(--text-muted)" strokeDasharray="2 3" />
            {series.map((s) => {
              const v = s.values[activeIdx!];
              return v !== null && (!useLog || v > 0) ? <circle key={s.id} cx={x(activeYear)} cy={y(v)} r={4} fill="var(--surface-base)" stroke={s.color} strokeWidth={2} /> : null;
            })}
          </g>
        )}
        {!hasAny && (
          <text x={W / 2} y={H / 2} textAnchor="middle" fill="var(--text-muted)" fontSize="13">
            No observations in this range
          </text>
        )}
      </svg>
      <div className="mt-2 min-h-[2.5rem] text-xs text-ink-2" aria-live="polite">
        {activeYear !== null ? (
          <div className="flex flex-wrap gap-x-4 gap-y-1">
            <span className="tabular text-ink">{activeYear}</span>
            {series.map((s) => (
              <span key={s.id} className="flex items-center gap-1.5">
                <svg width="16" height="6" aria-hidden="true">
                  <line x1="0" x2="16" y1="3" y2="3" stroke={s.color} strokeWidth="2" strokeDasharray={s.dash} />
                </svg>
                {s.label}: <span className="tabular text-ink">{format(s.values[activeIdx!])}</span>
              </span>
            ))}
          </div>
        ) : (
          <span className="text-ink-3">Hover, tap or focus the chart and use ← → to read values. Breaks in a line are years without observations.</span>
        )}
      </div>
      <figcaption id={descId} className="sr-only">
        {series
          .map((s) => {
            const obs = s.values.map((v, i) => (v === null ? null : `${years[i]}: ${format(v)}`)).filter(Boolean);
            return `${s.label}: ${obs.length} observations${obs.length ? `, first ${obs[0]}, last ${obs[obs.length - 1]}` : ""}.`;
          })
          .join(" ")}
      </figcaption>
    </figure>
  );
}
