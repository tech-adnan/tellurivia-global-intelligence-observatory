"use client";
import { useMemo, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import type { Entity, TradeFlowsArtifact } from "@/lib/data/schemas";
import { loadTradeFlows } from "@/lib/data/client";
import { useAsync } from "@/lib/data/use-data";
import { ChoroplethMap } from "@/components/maps/ChoroplethMap";
import { ColorLegend } from "@/components/charts/Legend";
import { RankingBars } from "@/components/charts/RankingBars";
import { ErrorState, LoadingBlock, Notice } from "@/components/ui/States";
import { makeColorScale } from "@/lib/scales";
import { formatCompact } from "@/lib/format";
import { csvWithMetadata, downloadText, safeFilename } from "@/lib/csv";
import { brand } from "@/config/brand";

type Direction = "export" | "import";

const usd = (v: number) => `US$${formatCompact(v, 1)}`;
const pct = (v: number) => `${v.toFixed(1)}%`;

/**
 * Reporter-side bilateral merchandise trade (UN Comtrade, HS TOTAL). One reporter at a time, one
 * direction at a time; partner shares are of the reporter's own World total. Mirror flows (what the
 * partner reports) are never merged or summed with the reporter's figures.
 */
export function TradePartners({ entities }: { entities: Entity[] }) {
  const res = useAsync((signal) => loadTradeFlows(signal), []);
  if (res.status === "loading") return <LoadingBlock label="Loading trade flows" className="h-96" />;
  if (res.status === "error") return <ErrorState title="Trade flows could not be loaded" detail={res.error.message} onRetry={res.retry} />;
  return <TradeView data={res.data} entities={entities} />;
}

function TradeView({ data, entities }: { data: TradeFlowsArtifact; entities: Entity[] }) {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const names = useMemo(() => new Map(entities.map((e) => [e.id, e.name])), [entities]);
  const c = params.get("c");
  const reporter = c && data.reporters.includes(c) ? c : data.reporters.includes("ind") ? "ind" : data.reporters[0];
  const focusIsReporter = !c || data.reporters.includes(c);
  const [direction, setDirection] = useState<Direction>("export");

  const flows = useMemo(() => data.flows.filter((f) => f.reporter === reporter && f.direction === direction && f.value !== null), [data, reporter, direction]);
  const total = data.totals[reporter]?.[direction] ?? null;
  const byPartner = useMemo(() => new Map(flows.map((f) => [f.partner, f.value as number])), [flows]);
  const scale = useMemo(() => {
    const vals = flows.map((f) => f.value as number).filter((v) => v > 0);
    if (!vals.length) return null;
    return makeColorScale({ palette: "sequential", scale: "log", domain: [Math.max(1e6, Math.min(...vals)), Math.max(...vals)] });
  }, [flows]);
  const top = flows.slice(0, 12);
  const valuation = flows[0]?.valuation ?? "unknown";
  const other = direction === "export" ? "import" : "export";
  const totals = data.totals[reporter];
  const balance = totals?.export != null && totals?.import != null ? totals.export - totals.import : null;

  const choose = (id: string) => {
    const q = new URLSearchParams(params.toString());
    q.set("c", id);
    router.replace(`${pathname}?${q.toString()}`, { scroll: false });
  };

  const exportCsv = () => {
    const rows = data.flows
      .filter((f) => f.reporter === reporter)
      .map((f) => [f.reporter, names.get(f.reporter) ?? f.reporter, f.partner, names.get(f.partner) ?? f.partner, f.direction, f.period, f.value ?? "", f.currency, f.valuation, f.classification, f.commodityCode, f.status]);
    const csv = csvWithMetadata(
      { product: brand.fullName, release: data.releaseId, source: data.attribution, exported: new Date().toISOString(), note: "Reporter-side values as declared by the reporter. Exports are FOB and imports CIF where labelled; partner mirror figures differ and are not merged. Partners that are areas or aggregates are excluded." },
      ["reporter_id", "reporter_name", "partner_id", "partner_name", "direction", "year", "value", "currency", "valuation", "classification", "commodity", "status"],
      rows,
    );
    downloadText(`${brand.exportFilePrefix}-trade-${safeFilename(reporter)}-${data.period}.csv`, csv);
  };

  return (
    <div className="space-y-6">
      {!focusIsReporter && (
        <Notice tone="info">
          {names.get(c!) ?? c} is not one of the {data.reporters.length} reporters in this extract. Its trade appears below only as a partner of those reporters. Showing {names.get(reporter)}.
        </Notice>
      )}
      <div className="flex flex-wrap items-end gap-4">
        <div>
          <p className="label" id="tp-rep">
            Reporter
          </p>
          <div className="flex flex-wrap gap-1" role="group" aria-labelledby="tp-rep">
            {data.reporters.map((id) => (
              <button key={id} type="button" className="btn btn-secondary btn-sm" aria-pressed={id === reporter} onClick={() => choose(id)}>
                {names.get(id) ?? id}
              </button>
            ))}
          </div>
        </div>
        <div>
          <p className="label" id="tp-dir">
            Direction
          </p>
          <div className="flex gap-1" role="group" aria-labelledby="tp-dir">
            {(["export", "import"] as const).map((d) => (
              <button key={d} type="button" className="btn btn-secondary btn-sm" aria-pressed={d === direction} onClick={() => setDirection(d)}>
                {d === "export" ? "Exports to partners" : "Imports from partners"}
              </button>
            ))}
          </div>
        </div>
      </div>

      <dl className="grid gap-3 sm:grid-cols-3">
        <div className="panel p-4">
          <dt className="text-xs text-ink-3">Exports, all partners ({data.period})</dt>
          <dd className="tabular mt-1 text-lg text-ink">{totals?.export != null ? usd(totals.export) : "No data"}</dd>
        </div>
        <div className="panel p-4">
          <dt className="text-xs text-ink-3">Imports, all partners ({data.period})</dt>
          <dd className="tabular mt-1 text-lg text-ink">{totals?.import != null ? usd(totals.import) : "No data"}</dd>
        </div>
        <div className="panel p-4">
          <dt className="text-xs text-ink-3">Merchandise balance (exports − imports)</dt>
          <dd className="tabular mt-1 text-lg text-ink">{balance !== null ? `${balance < 0 ? "−" : "+"}${usd(Math.abs(balance))}` : "No data"}</dd>
        </div>
      </dl>

      <div className="grid gap-8 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)]">
        <figure>
          <ChoroplethMap
            fill={(id) => (id === reporter ? "#e8edf5" : scale ? scale.color(id ? byPartner.get(id) ?? null : null) : "#2b323c")}
            selected={reporter}
            label={(id, n) => `${(id && names.get(id)) || n}: ${id === reporter ? "reporter" : id && byPartner.has(id) ? usd(byPartner.get(id)!) : "no reported flow"}`}
            ariaLabel={`Map of ${names.get(reporter)}'s ${direction}s by partner in ${data.period}. The ranked table lists the largest partners.`}
          />
          {scale && (
            <div className="mt-3">
              <ColorLegend scale={scale} unit={`US$, ${direction}s reported by ${names.get(reporter)} (${valuation})`} />
            </div>
          )}
        </figure>
        <div>
          <h3 className="text-sm font-medium text-ink">
            Largest {direction === "export" ? "export destinations" : "import origins"}, {data.period}
          </h3>
          <p className="mt-1 text-xs text-ink-3">Share of {names.get(reporter)}&apos;s reported {direction}s to all partners{total === null ? " (total not reported)" : ""}.</p>
          <div className="mt-3">
            <RankingBars
              caption={`Largest ${direction} partners of ${names.get(reporter)} in ${data.period}`}
              rows={top.map((f) => ({ id: f.partner, label: names.get(f.partner) ?? f.partner, value: f.value as number, year: f.period, href: `/countries/${f.partner}/` }))}
              format={(v) => (total ? `${usd(v)} · ${pct((v / total) * 100)}` : usd(v))}
              color={direction === "export" ? "var(--pal-intelligence-blue)" : "var(--pal-signal-teal)"}
            />
          </div>
          <button type="button" className="btn btn-secondary btn-sm mt-4" onClick={exportCsv}>
            Download {names.get(reporter)} flows (CSV)
          </button>
        </div>
      </div>

      <div className="prose-t max-w-3xl text-sm">
        <p>
          {data.attribution}. Annual merchandise trade, HS classification, all commodities. Values are as declared by {names.get(reporter)}: exports valued {direction === "export" ? valuation : "FOB"}, imports CIF where labelled. The same flow reported by the partner (its {other}s) generally differs because of valuation, timing, confidentiality and re-exports, so the two sides are never added or averaged here.
        </p>
        <p>
          Partners that are areas or aggregates (for example &ldquo;Areas, not elsewhere specified&rdquo;) are excluded, so partner shares need not sum to 100%. Services trade is not included.
        </p>
      </div>
    </div>
  );
}
