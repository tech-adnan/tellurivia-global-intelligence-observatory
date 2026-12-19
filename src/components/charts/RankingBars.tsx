import Link from "next/link";

export interface RankingRow {
  id: string;
  label: string;
  value: number;
  year: number;
  href?: string;
}

/** Horizontal ranked bars with exact values and per-row observation years (server-renderable). */
export function RankingBars({ rows, format, max, caption, color = "var(--accent)" }: { rows: RankingRow[]; format: (v: number) => string; max?: number; caption: string; color?: string }) {
  const hi = max ?? Math.max(...rows.map((r) => Math.abs(r.value)), 1);
  return (
    <table className="w-full text-sm">
      <caption className="sr-only">{caption}</caption>
      <thead className="sr-only">
        <tr>
          <th scope="col">Rank</th>
          <th scope="col">Country</th>
          <th scope="col">Value</th>
          <th scope="col">Year</th>
        </tr>
      </thead>
      <tbody>
        {rows.map((r, i) => (
          <tr key={r.id} className="group">
            <td className="tabular w-7 py-1.5 pr-2 align-middle text-xs text-ink-3">{i + 1}</td>
            <th scope="row" className="w-[38%] py-1.5 pr-3 text-left align-middle font-normal">
              {r.href ? (
                <Link href={r.href} className="text-ink-2 hover:text-ink">
                  {r.label}
                </Link>
              ) : (
                <span className="text-ink-2">{r.label}</span>
              )}
            </th>
            <td className="py-1.5 align-middle">
              <div className="flex items-center gap-2">
                <div className="h-2 flex-1 rounded-sm bg-sunken">
                  <div className="h-2 rounded-sm" style={{ width: `${Math.max(1, (Math.abs(r.value) / hi) * 100)}%`, background: color, opacity: r.value < 0 ? 0.55 : 1 }} />
                </div>
                <span className="tabular min-w-28 shrink-0 whitespace-nowrap text-right text-xs text-ink">{format(r.value)}</span>
              </div>
            </td>
            <td className="tabular w-12 py-1.5 pl-2 text-right align-middle text-xs text-ink-3">{r.year}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
