import type { LineSeries } from "./LineChart";

/** Equivalent tabular view of chart data (Directive §20, §30): the canvas/SVG is never the only access path. */
export function SeriesTable({ years, series, format, caption }: { years: number[]; series: LineSeries[]; format: (v: number | null) => string; caption: string }) {
  const rows = years.map((y, i) => ({ y, vals: series.map((s) => s.values[i]) })).filter((r) => r.vals.some((v) => v !== null));
  return (
    <details className="mt-3 text-sm">
      <summary className="cursor-pointer text-ink-3 hover:text-ink">View data table ({rows.length} years with data)</summary>
      <div className="mt-2 max-h-80 overflow-auto rounded-md border border-line">
        <table className="data-table">
          <caption className="sr-only">{caption}</caption>
          <thead>
            <tr>
              <th scope="col">Year</th>
              {series.map((s) => (
                <th key={s.id} scope="col" className="num">
                  {s.label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.y}>
                <th scope="row" className="tabular font-normal text-ink-2">
                  {r.y}
                </th>
                {r.vals.map((v, k) => (
                  <td key={k} className={`num ${v === null ? "text-ink-3" : ""}`}>
                    {format(v)}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </details>
  );
}
