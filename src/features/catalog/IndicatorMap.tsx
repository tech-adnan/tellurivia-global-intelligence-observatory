"use client";
import { useMemo } from "react";
import { loadIndicator, loadEntities } from "@/lib/data/client";
import { useAsync } from "@/lib/data/use-data";
import { computeDomain, makeColorScale } from "@/lib/scales";
import { valueAt } from "@/lib/series";
import { formatValue } from "@/lib/format";
import { ChoroplethMap } from "@/components/maps/ChoroplethMap";
import { ColorLegend } from "@/components/charts/Legend";
import { LoadingBlock } from "@/components/ui/States";

/** Static-year choropleth for an indicator (system pages, insights). */
export function IndicatorMap({ indicatorId, year, palette, scale, midpoint, unit, unitShort, precision, title }: { indicatorId: string; year: number; palette: "sequential" | "diverging"; scale: "linear" | "log"; midpoint: number | null; unit: string; unitShort: string; precision: number; title: string }) {
  const d = useAsync(async (s) => ({ art: await loadIndicator(indicatorId, s), entities: await loadEntities(s) }), [indicatorId]);
  const sc = useMemo(() => {
    if (d.status !== "ready") return null;
    const { domain, clamped } = computeDomain(d.data.art, { log: scale === "log", excludeIds: ["agg-world"] });
    return makeColorScale({ palette, scale, domain, midpoint, clamped });
  }, [d.status, d.data, palette, scale, midpoint]);
  if (d.status !== "ready" || !sc) return <LoadingBlock className="aspect-[1.92] h-auto" />;
  const names = new Map(d.data.entities.map((e) => [e.id, e.name]));
  const v = (id: string | null) => (id ? valueAt(d.data.art.years, d.data.art.series[id], year) : null);
  return (
    <div>
      <ChoroplethMap fill={(id) => sc.color(v(id))} label={(id, n) => `${(id && names.get(id)) || n}: ${formatValue(v(id), { precision, unitShort })}`} ariaLabel={`${title}, ${year}. Exact values in the ranked table.`} />
      <div className="mt-3">
        <ColorLegend scale={sc} unit={unit} />
      </div>
    </div>
  );
}
