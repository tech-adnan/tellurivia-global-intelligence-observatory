"use client";
import { memo, useMemo, useState } from "react";
import { geoEqualEarth, geoPath, geoOrthographic, type GeoProjection } from "d3-geo";
import { feature } from "topojson-client";
import type { Feature, FeatureCollection, Geometry } from "geojson";
import type { Topology, GeometryCollection } from "topojson-specification";
import { loadTopology } from "@/lib/data/client";
import { useAsync } from "@/lib/data/use-data";
import { MISSING_FILL } from "@/lib/scales";

export type CountryFeature = Feature<Geometry, { name: string; entity: string | null }>;

export function topologyToFeatures(t: Topology): CountryFeature[] {
  const fc = feature(t, t.objects.countries as GeometryCollection<{ name: string; entity: string | null }>) as unknown as FeatureCollection<Geometry, { name: string; entity: string | null }>;
  return fc.features;
}

interface Props {
  fill: (entityId: string | null) => string;
  selected?: string | null;
  highlight?: Set<string> | null;
  onSelect?: (entityId: string) => void;
  onHover?: (entityId: string | null) => void;
  label: (entityId: string | null, name: string) => string;
  resolution?: "50m" | "110m";
  ariaLabel: string;
  /** Optional orthographic rotation [λ, φ] for journey "camera" moves. */
  rotate?: [number, number] | null;
  className?: string;
}

/**
 * Accessible 2D choropleth (Directive §12 fallback, §20). Missing data uses a hatched pattern,
 * not just a colour. Keyboard and screen-reader access to the same values is provided by the
 * surrounding search and data-table controls; the map itself is a pointer convenience.
 */
export const ChoroplethMap = memo(function ChoroplethMap({ fill, selected, highlight, onSelect, onHover, label, resolution = "110m", ariaLabel, rotate = null, className = "" }: Props) {
  const topo = useAsync((s) => loadTopology(resolution, s), [resolution]);
  const [tip, setTip] = useState<{ x: number; y: number; text: string } | null>(null);
  const W = 960;
  const H = rotate ? 960 : 500;
  const features = useMemo(() => (topo.status === "ready" ? topologyToFeatures(topo.data) : []), [topo.status, topo.data]);
  const projection: GeoProjection | null = useMemo(() => {
    if (!features.length) return null;
    const fc = { type: "FeatureCollection", features } as FeatureCollection;
    if (rotate) return geoOrthographic().rotate([-rotate[0], -rotate[1]]).fitExtent([[10, 10], [W - 10, H - 10]], { type: "Sphere" });
    return geoEqualEarth().fitExtent([[4, 4], [W - 4, H - 4]], fc);
  }, [features, rotate, H]);
  const path = useMemo(() => (projection ? geoPath(projection).digits(1) : null), [projection]);

  if (topo.status === "error")
    return (
      <div role="alert" className="flex aspect-[2/1] w-full flex-col items-center justify-center gap-3 rounded-lg border border-line text-sm text-ink-3">
        Boundary data failed to load.
        <button className="btn btn-secondary btn-sm" onClick={topo.retry}>
          Retry
        </button>
      </div>
    );
  if (!path) return <div className={`skeleton w-full ${rotate ? "aspect-square" : "aspect-[1.92]"}`} aria-busy="true" aria-label="Loading map" />;

  return (
    <div className={`relative ${className}`}>
      <svg viewBox={`0 0 ${W} ${H}`} className="h-auto w-full" role="img" aria-label={ariaLabel} onPointerLeave={() => (setTip(null), onHover?.(null))}>
        <defs>
          <pattern id={`hatch-${resolution}`} width="5" height="5" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
            <rect width="5" height="5" fill={MISSING_FILL} />
            <line x1="0" y1="0" x2="0" y2="5" stroke="#2c3849" strokeWidth="1.6" />
          </pattern>
        </defs>
        {rotate && <path d={path({ type: "Sphere" }) ?? ""} fill="#0b1420" stroke="var(--border-subtle)" />}
        <g>
          {features.map((f, i) => {
            const id = f.properties.entity;
            const c = fill(id);
            const isSel = !!id && id === selected;
            const dim = highlight && (!id || !highlight.has(id));
            return (
              <path
                key={`${id ?? f.properties.name}-${i}`}
                d={path(f) ?? ""}
                data-id={id ?? undefined}
                fill={c === MISSING_FILL ? `url(#hatch-${resolution})` : c}
                fillOpacity={dim ? 0.25 : 1}
                stroke={isSel ? "var(--pal-lunar-white)" : "#0a121c"}
                strokeWidth={isSel ? 1.6 : 0.4}
                className={id && onSelect ? "cursor-pointer" : undefined}
                onPointerMove={(e) => {
                  const r = (e.currentTarget.ownerSVGElement as SVGSVGElement).getBoundingClientRect();
                  setTip({ x: e.clientX - r.left, y: e.clientY - r.top, text: label(id, f.properties.name) });
                  onHover?.(id);
                }}
                onClick={() => id && onSelect?.(id)}
              />
            );
          })}
        </g>
        {selected &&
          features
            .filter((f) => f.properties.entity === selected)
            .map((f, i) => <path key={`sel-${i}`} d={path(f) ?? ""} fill="none" stroke="var(--pal-lunar-white)" strokeWidth={1.6} pointerEvents="none" />)}
      </svg>
      {tip && (
        <div className="pointer-events-none absolute z-10 max-w-[16rem] rounded-md border border-line-strong bg-overlay px-2.5 py-1.5 text-xs text-ink shadow-lg" style={{ left: Math.min(tip.x + 12, 9999), top: tip.y + 12 }}>
          {tip.text}
        </div>
      )}
    </div>
  );
});
