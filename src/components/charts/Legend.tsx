import type { ColorScale } from "@/lib/scales";
import { DIVERGING_STOPS, MISSING_FILL, SEQUENTIAL_STOPS } from "@/lib/scales";
import { formatCompact } from "@/lib/format";

export function ColorLegend({ scale, unit, title, compactOnMobile = false }: { scale: ColorScale; unit: string; title?: string; compactOnMobile?: boolean }) {
  const stops = scale.kind === "diverging" ? DIVERGING_STOPS : SEQUENTIAL_STOPS;
  const gradient = `linear-gradient(90deg, ${stops.map((c, i) => `${c} ${(i / (stops.length - 1)) * 100}%`).join(", ")})`;
  return (
    <figure className="w-full max-w-sm text-xs text-ink-3" aria-label={`Colour legend${title ? ` for ${title}` : ""}`}>
      {title && <figcaption className="mb-1.5 text-ink-2">{title}</figcaption>}
      <div className="h-2.5 rounded-sm" style={{ background: gradient }} aria-hidden="true" />
      <div className="relative mt-1 h-4">
        {scale.ticks.map((t, i) => (
          <span key={i} className="tabular absolute -translate-x-1/2 whitespace-nowrap" style={{ left: `${scale.position(t) * 100}%` }}>
            {formatCompact(t, 1)}
          </span>
        ))}
      </div>
      {compactOnMobile && <p className="mt-1.5 truncate sm:hidden">Grey hatch: no data · {unit}</p>}
      <div className={`mt-2 flex-wrap items-center gap-x-4 gap-y-1 ${compactOnMobile ? "hidden sm:flex" : "flex"}`}>
        <span className="flex items-center gap-1.5">
          <svg width="14" height="10" aria-hidden="true">
            <defs>
              <pattern id="lg-hatch" width="4" height="4" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
                <rect width="4" height="4" fill={MISSING_FILL} />
                <line x1="0" y1="0" x2="0" y2="4" stroke="#3a4658" strokeWidth="1.5" />
              </pattern>
            </defs>
            <rect width="14" height="10" fill="url(#lg-hatch)" stroke="#34465d" />
          </svg>
          No data
        </span>
        <span>{unit}</span>
        <span>
          {scale.scaleType === "log" ? "Log scale" : scale.scaleType === "symlog" ? "Symmetric log scale" : "Linear scale"}
          {scale.kind === "diverging" ? `, centred on ${formatCompact(scale.midpoint ?? 0)}` : ""}
        </span>
        {scale.clamped && <span title="Values beyond the 2nd–98th percentile take the end colours">Extremes clamped (2nd–98th pct.)</span>}
      </div>
    </figure>
  );
}
