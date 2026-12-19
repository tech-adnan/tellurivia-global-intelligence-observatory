"use client";
import { useMemo, useState } from "react";
import type { CatalogIndicator } from "@/lib/data/schemas";
import { DOMAINS } from "@/lib/data/indicator-registry";
import { LineChart } from "@/components/charts/LineChart";
import { SeriesTable } from "@/components/charts/DataTable";
import { fmt } from "@/lib/indicators";
import { gapYears } from "@/lib/series";
import { csvWithMetadata, downloadText, safeFilename } from "@/lib/csv";
import { statusFor } from "@/lib/status";
import { brand } from "@/config/brand";
import { loadCatalog, loadCountry } from "@/lib/data/client";
import { useAsync } from "@/lib/data/use-data";
import { ErrorState, LoadingBlock } from "@/components/ui/States";

interface Props {
  entityId: string;
  entityName: string;
  years: number[];
  series: Record<string, (number | null)[]>;
  world: Record<string, (number | null)[]>;
  indicators: CatalogIndicator[];
  releaseId: string;
}

/**
 * Loads the country artifact, world aggregate and catalog in the browser so the series are not
 * duplicated into every prerendered profile's HTML and RSC payload.
 */
export function CountryCharts({ entityId, entityName, releaseId }: { entityId: string; entityName: string; releaseId: string }) {
  const res = useAsync(
    async (signal) => {
      const [catalog, art, world] = await Promise.all([loadCatalog(signal), loadCountry(entityId, signal), loadCountry("agg-world", signal).catch(() => null)]);
      return { catalog, art, world };
    },
    [entityId],
  );
  if (res.status === "loading") return <LoadingBlock label="Loading historical series" className="h-[420px]" />;
  if (res.status === "error") return <ErrorState title="Historical series could not be loaded" detail={res.error.message} onRetry={res.retry} />;
  const { catalog, art, world } = res.data;
  const indicators = catalog.indicators.filter((i) => i.available && art.indicators[i.id]);
  return <CountryChartsView entityId={entityId} entityName={entityName} years={art.years} series={art.indicators} world={world && world.years.join() === art.years.join() ? world.indicators : {}} indicators={indicators} releaseId={releaseId} />;
}

/** Domain tabs (WAI-ARIA tabs pattern) with historical charts, table alternative and downloads. */
function CountryChartsView({ entityId, entityName, years, series, world, indicators, releaseId }: Props) {
  const domains = DOMAINS.filter((d) => indicators.some((i) => i.domain === d.id && series[i.id]));
  const [tab, setTab] = useState(domains[0]?.id);
  const inDomain = indicators.filter((i) => i.domain === tab && series[i.id]);
  const [sel, setSel] = useState<Record<string, string>>({});
  const indId = sel[tab ?? ""] ?? inDomain.find((i) => i.featured)?.id ?? inDomain[0]?.id;
  const meta = indicators.find((i) => i.id === indId);
  const format = useMemo(() => (meta ? fmt(meta) : () => ""), [meta]);
  const [showWorld, setShowWorld] = useState(true);

  if (!domains.length || !meta || !tab) return <p className="text-sm text-ink-3">No historical observations are available for {entityName} in this release.</p>;

  const s = series[meta.id];
  const gaps = gapYears(years, s);
  const lines = [{ id: entityId, label: entityName, color: "var(--pal-intelligence-blue)", values: s }];
  if (showWorld && world[meta.id]) lines.push({ id: "agg-world", label: "World", color: "var(--pal-muted-slate)", dash: "4 3", values: world[meta.id] } as (typeof lines)[number]);

  const exportCsv = () => {
    const rows: unknown[][] = [];
    for (const ind of indicators) {
      const v = series[ind.id];
      if (!v) continue;
      v.forEach((val, i) => {
        if (val === null) return;
        rows.push([entityId, entityName, ind.id, ind.name, years[i], val, ind.unit, statusFor(ind, years[i], val).status, ind.sourceCitation]);
      });
    }
    const csv = csvWithMetadata(
      { product: brand.fullName, entity: `${entityName} (${entityId})`, release: releaseId, exported: new Date().toISOString(), note: "Missing observations are omitted (never zero). See /methodology for definitions and limitations." },
      ["entity_id", "entity_name", "indicator_id", "indicator_name", "year", "value", "unit", "status", "source"],
      rows,
    );
    downloadText(`${brand.exportFilePrefix}-${safeFilename(entityId)}-${releaseId}.csv`, csv);
  };
  const exportJson = () => {
    const body = { product: brand.fullName, release: releaseId, entity: { id: entityId, name: entityName }, years, indicators: Object.fromEntries(indicators.filter((i) => series[i.id]).map((i) => [i.id, { name: i.name, unit: i.unit, source: i.sourceCitation, values: series[i.id] }])) };
    downloadText(`${brand.exportFilePrefix}-${safeFilename(entityId)}-${releaseId}.json`, JSON.stringify(body, null, 2), "application/json");
  };

  return (
    <div>
      <div role="tablist" aria-label="Intelligence domains" className="flex flex-wrap gap-1 border-b border-line">
        {domains.map((d) => (
          <button
            key={d.id}
            role="tab"
            id={`tab-${d.id}`}
            aria-selected={tab === d.id}
            aria-controls={`panel-${d.id}`}
            tabIndex={tab === d.id ? 0 : -1}
            className="-mb-px border-b-2 border-transparent px-3 py-2 text-sm text-ink-3 hover:text-ink aria-selected:border-blue aria-selected:text-ink"
            onClick={() => setTab(d.id)}
            onKeyDown={(e) => {
              const i = domains.findIndex((x) => x.id === tab);
              if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
                const n = domains[(i + (e.key === "ArrowRight" ? 1 : domains.length - 1)) % domains.length];
                setTab(n.id);
                document.getElementById(`tab-${n.id}`)?.focus();
              }
            }}
          >
            {d.name}
          </button>
        ))}
      </div>
      <div role="tabpanel" id={`panel-${tab}`} aria-labelledby={`tab-${tab}`} className="pt-5">
        <div className="flex flex-wrap items-end gap-3">
          <div className="min-w-[16rem] flex-1">
            <label htmlFor="cc-ind" className="label">
              Indicator
            </label>
            <select id="cc-ind" className="field" value={meta.id} onChange={(e) => setSel({ ...sel, [tab]: e.target.value })}>
              {inDomain.map((i) => (
                <option key={i.id} value={i.id}>
                  {i.name}
                </option>
              ))}
            </select>
          </div>
          {world[meta.id] && (
            <label className="flex items-center gap-2 pb-2 text-sm text-ink-2">
              <input type="checkbox" checked={showWorld} onChange={(e) => setShowWorld(e.target.checked)} className="h-4 w-4 accent-[var(--accent)]" /> Show world aggregate
            </label>
          )}
        </div>
        <p className="mt-3 text-sm text-ink-3">{meta.definition}</p>
        <div className="mt-4">
          <LineChart title={`${meta.name}, ${entityName}`} unit={meta.unit} years={years} series={lines} format={format} log={meta.scale === "log" && !showWorld} />
        </div>
        {gaps.length > 0 && <p className="text-xs text-amber">Gaps (no observation): {gaps.join(", ")}.</p>}
        <SeriesTable years={years} series={lines} format={format} caption={`${meta.name} for ${entityName} by year`} />
        <p className="mt-3 text-xs text-ink-3">
          Source: {meta.sourceCitation}. {meta.comparability[0]}
        </p>
      </div>
      <div className="mt-8 flex flex-wrap gap-2">
        <button type="button" className="btn btn-secondary btn-sm" onClick={exportCsv}>
          Download all observations (CSV)
        </button>
        <button type="button" className="btn btn-ghost btn-sm" onClick={exportJson}>
          JSON
        </button>
      </div>
    </div>
  );
}
