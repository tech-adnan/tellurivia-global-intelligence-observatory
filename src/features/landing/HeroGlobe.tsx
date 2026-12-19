"use client";
import dynamic from "next/dynamic";
import { useRouter } from "next/navigation";
import { useCallback, useMemo, useState } from "react";
import { loadEntities, loadIndicator, loadTopology } from "@/lib/data/client";
import { useAsync } from "@/lib/data/use-data";
import { computeDomain, makeColorScale } from "@/lib/scales";
import { valueAt } from "@/lib/series";
import { useReducedMotion, useWebGL } from "@/lib/hooks";
import { ChoroplethMap, topologyToFeatures } from "@/components/maps/ChoroplethMap";
import { CountrySearch } from "@/components/ui/CountrySearch";
import { formatValue } from "@/lib/format";

const GlobeView = dynamic(() => import("@/components/maps/GlobeView"), { ssr: false });

/**
 * Hero Earth: genuinely interactive (drag, zoom, hover values, click → country profile),
 * coloured by a real indicator. Loads after first paint so it never blocks navigation.
 */
export function HeroGlobe({ indicatorId, indicatorLabel, unitShort, precision, year }: { indicatorId: string; indicatorLabel: string; unitShort: string; precision: number; year: number }) {
  const router = useRouter();
  const reduced = useReducedMotion();
  const { support, lowPower } = useWebGL();
  const [failed, setFailed] = useState(false);
  const [hover, setHover] = useState<{ id: string | null; name: string | null }>({ id: null, name: null });
  const data = useAsync(async (s) => {
    const [topo, art, entities] = await Promise.all([loadTopology(lowPower ? "110m" : "50m", s), loadIndicator(indicatorId, s), loadEntities(s)]);
    return { features: topologyToFeatures(topo), art, entities };
  }, [indicatorId, lowPower]);

  const scale = useMemo(() => {
    if (data.status !== "ready") return null;
    const { domain, clamped } = computeDomain(data.data.art, { log: false, excludeIds: ["agg-world"] });
    return makeColorScale({ palette: "sequential", scale: "linear", domain, clamped });
  }, [data.status, data.data]);
  const value = useCallback((id: string | null) => (id && data.status === "ready" ? valueAt(data.data.art.years, data.data.art.series[id], year) : null), [data.status, data.data, year]);
  const fill = useCallback((id: string | null) => (scale ? scale.color(value(id)) : "#2b323c"), [scale, value]);
  const names = useMemo(() => new Map(data.status === "ready" ? data.data.entities.map((e) => [e.id, e.name]) : []), [data.status, data.data]);
  const go = (id: string) => router.push(`/countries/${id}/`);
  const fmt = (v: number | null) => formatValue(v, { precision, unitShort });

  return (
    <div className="relative h-full w-full">
      {data.status === "ready" && support === "supported" && !failed ? (
        <GlobeView
          features={data.data.features}
          fill={fill}
          selected={hover.id}
          highlight={null}
          arcs={[]}
          focus={null}
          reducedMotion={reduced}
          autoRotate={!hover.id}
          lowPower={lowPower}
          onSelect={go}
          onHover={(id, name) => setHover({ id, name })}
          onFailure={() => setFailed(true)}
          ariaLabel={`Interactive globe coloured by ${indicatorLabel} in ${year}. Select a country to open its profile, or use the search field.`}
        />
      ) : data.status === "ready" ? (
        <div className="absolute inset-0 flex items-center p-4">
          <ChoroplethMap fill={fill} onSelect={go} label={(id, n) => `${(id && names.get(id)) || n}: ${fmt(value(id))}`} ariaLabel={`World map coloured by ${indicatorLabel} in ${year}`} className="w-full" />
        </div>
      ) : (
        <div className="absolute inset-0 grid place-items-center">
          <div className="h-[60%] w-[60%] max-w-[520px] rounded-full border border-line bg-raised/40" aria-hidden="true" />
        </div>
      )}
      <div className="pointer-events-none absolute inset-x-0 bottom-4 flex justify-center px-4">
        <div className="pointer-events-auto w-full max-w-md rounded-lg border border-line bg-overlay/85 p-3 backdrop-blur">
          <p className="mb-2 flex items-center justify-between text-xs text-ink-3">
            <span>
              {indicatorLabel}, <span className="tabular">{year}</span>
            </span>
            <span className="tabular text-ink-2" aria-live="polite">
              {hover.id ? `${names.get(hover.id) ?? hover.name}: ${fmt(value(hover.id))}` : "Drag to rotate · select a country"}
            </span>
          </p>
          <CountrySearch entities={data.status === "ready" ? data.data.entities : []} onSelect={(e) => go(e.id)} compact label="Open a country profile" placeholder="Jump to a country profile…" />
        </div>
      </div>
    </div>
  );
}
