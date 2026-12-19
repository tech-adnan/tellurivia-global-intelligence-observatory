"use client";
import { useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import type { Catalog, CatalogIndicator } from "@/lib/data/schemas";
import { DOMAINS } from "@/lib/data/indicator-registry";
import { loadEntities, loadIndicator } from "@/lib/data/client";
import { csvWithMetadata, downloadText, safeFilename } from "@/lib/csv";
import { statusFor } from "@/lib/status";
import { brand } from "@/config/brand";
import { formatDate } from "@/lib/format";

export function DataCatalog({ catalog }: { catalog: Catalog }) {
  const params = useSearchParams();
  const [q, setQ] = useState(params.get("q") ?? "");
  const [domain, setDomain] = useState("");
  const [avail, setAvail] = useState<"all" | "available" | "pending">("all");
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const list = useMemo(() => {
    const n = q.trim().toLowerCase();
    return catalog.indicators.filter((i) => (!domain || i.domain === domain) && (avail === "all" || (avail === "available") === i.available) && (!n || [i.id, i.name, i.definition, i.sourceField, i.sourceCitation].some((s) => s.toLowerCase().includes(n))));
  }, [catalog, q, domain, avail]);

  const exportIndicator = async (ind: CatalogIndicator, kind: "csv" | "json") => {
    setBusy(ind.id);
    setError(null);
    try {
      const [art, entities] = await Promise.all([loadIndicator(ind.id), loadEntities()]);
      const names = new Map(entities.map((e) => [e.id, e]));
      const src = catalog.sources.find((s) => s.id === ind.sourceId)!;
      const base = `${brand.exportFilePrefix}-${safeFilename(ind.id)}-${catalog.release.releaseId}`;
      if (kind === "csv") {
        const rows: unknown[][] = [];
        for (const [id, s] of Object.entries(art.series)) s.forEach((v, i) => v !== null && rows.push([id, names.get(id)?.iso3 ?? "", names.get(id)?.name ?? id, art.years[i], v, ind.unit, statusFor(ind, art.years[i], v).status]));
        downloadText(
          `${base}.csv`,
          csvWithMetadata(
            { product: brand.fullName, indicator: `${ind.name} (${ind.id})`, unit: ind.unit, definition: ind.definition, source: ind.sourceCitation, source_dataset: `${src.organization} — ${src.dataset}`, license: src.license, retrieved: src.acquisition.retrievedAt ?? "", release: catalog.release.releaseId, transformation: ind.transformation, note: "Missing observations are omitted, never zero." },
            ["entity_id", "iso3", "entity_name", "year", "value", "unit", "status"],
            rows,
          ),
        );
      } else {
        downloadText(`${base}.json`, JSON.stringify({ product: brand.fullName, release: catalog.release.releaseId, indicator: ind, source: src, years: art.years, series: art.series }, null, 2), "application/json");
      }
    } catch (e) {
      setError(`Export failed: ${(e as Error).message}`);
    } finally {
      setBusy(null);
    }
  };

  return (
    <div>
      <form role="search" className="grid gap-3 md:grid-cols-[2fr_1fr_1fr]" onSubmit={(e) => e.preventDefault()}>
        <div>
          <label htmlFor="dc-q" className="label">
            Search indicators
          </label>
          <input id="dc-q" type="search" className="field" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Name, code, source…" />
        </div>
        <div>
          <label htmlFor="dc-d" className="label">
            Domain
          </label>
          <select id="dc-d" className="field" value={domain} onChange={(e) => setDomain(e.target.value)}>
            <option value="">All domains</option>
            {DOMAINS.map((d) => (
              <option key={d.id} value={d.id}>
                {d.name}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor="dc-a" className="label">
            Availability
          </label>
          <select id="dc-a" className="field" value={avail} onChange={(e) => setAvail(e.target.value as typeof avail)}>
            <option value="all">All registered</option>
            <option value="available">With data</option>
            <option value="pending">Pending acquisition</option>
          </select>
        </div>
      </form>
      <p className="mt-4 text-sm text-ink-3" aria-live="polite">
        {list.length} of {catalog.indicators.length} indicators
      </p>
      {error && (
        <p role="alert" className="mt-2 text-sm text-amber">
          {error}
        </p>
      )}
      <ul className="mt-4 divide-y divide-line rounded-lg border border-line">
        {list.map((i) => {
          const src = catalog.sources.find((s) => s.id === i.sourceId);
          return (
            <li key={i.id}>
              <details className="group" open={list.length === 1}>
                <summary className="flex cursor-pointer list-none flex-wrap items-center justify-between gap-3 px-4 py-3 hover:bg-raised">
                  <span>
                    <span className="block text-sm font-medium text-ink">{i.name}</span>
                    <span className="tabular mt-0.5 block text-xs text-ink-3">
                      {i.id} · {DOMAINS.find((d) => d.id === i.domain)?.name}
                    </span>
                  </span>
                  <span className={`text-xs ${i.available ? "text-teal" : "text-amber"}`}>{i.available ? `${i.coverage.countries} countries · ${i.coverage.firstYear}–${i.coverage.lastYear}` : "pending acquisition"}</span>
                </summary>
                <div className="grid gap-6 border-t border-line bg-sunken px-4 py-5 text-sm md:grid-cols-2">
                  <dl className="space-y-3">
                    <Meta k="Definition" v={i.definition} />
                    {i.sourceDefinition && <Meta k="Source definition" v={i.sourceDefinition} />}
                    <Meta k="Unit" v={i.unit} />
                    <Meta k="Transformation" v={i.transformation} />
                    <Meta k="Scale policy" v={`${i.scale === "log" ? "Logarithmic" : "Linear"} ${i.palette} colour scale${i.divergingMidpoint !== null ? `, midpoint ${i.divergingMidpoint}` : ""}; extremes beyond 2nd–98th percentile clamped.`} />
                    {i.statusRules.length > 0 && <Meta k="Observation status" v={i.statusRules.map((r) => `From ${r.fromYear}: ${r.status} — ${r.note}`).join(" ")} />}
                  </dl>
                  <dl className="space-y-3">
                    <Meta k="Source" v={i.sourceCitation} />
                    {src && (
                      <div>
                        <dt className="text-xs text-ink-3">Dataset and licence</dt>
                        <dd className="mt-0.5 text-ink-2">
                          <a className="link" href={src.url} rel="noopener noreferrer">
                            {src.organization} — {src.dataset}
                          </a>{" "}
                          · {src.license}
                        </dd>
                      </div>
                    )}
                    <Meta k="Source field" v={i.sourceField} mono />
                    <Meta k="Retrieved" v={src?.acquisition.retrievedAt ? formatDate(src.acquisition.retrievedAt) : "Not yet retrieved"} />
                    <Meta k="Release" v={catalog.release.releaseId} mono />
                    {(i.comparability.length > 0 || i.limitations.length > 0) && <Meta k="Comparability and limitations" v={[...i.comparability, ...i.limitations].join(" ")} />}
                    {i.available ? (
                      <div className="flex flex-wrap gap-2 pt-2">
                        <button type="button" className="btn btn-secondary btn-sm" disabled={busy === i.id} onClick={() => exportIndicator(i, "csv")}>
                          {busy === i.id ? "Preparing…" : "Download CSV"}
                        </button>
                        <button type="button" className="btn btn-ghost btn-sm" disabled={busy === i.id} onClick={() => exportIndicator(i, "json")}>
                          JSON
                        </button>
                        <Link className="btn btn-ghost btn-sm" href={`/explore/?i=${i.id}`}>
                          Map
                        </Link>
                      </div>
                    ) : (
                      <p className="text-xs text-amber">{src?.acquisition.detail}</p>
                    )}
                  </dl>
                </div>
              </details>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

function Meta({ k, v, mono = false }: { k: string; v: string; mono?: boolean }) {
  return (
    <div>
      <dt className="text-xs text-ink-3">{k}</dt>
      <dd className={`mt-0.5 leading-relaxed text-ink-2 ${mono ? "tabular" : ""}`}>{v}</dd>
    </div>
  );
}
