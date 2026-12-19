"use client";
import { useMemo, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import type { Entity } from "@/lib/data/schemas";
import { loadEntities, loadIndicator } from "@/lib/data/client";
import { useAsync } from "@/lib/data/use-data";
import { EMISSION_FACTORS, factorSensitivity, marginalEffects, normaliseMix, sumShares, validateMix, weightedIntensity, type ElecSource, type Mix } from "@/lib/scenarios/electricity-mix";
import { computeTradeExposure, ScenarioInputError } from "@/lib/scenarios/trade-exposure";
import { adjustGroups, dependencyRatios, oldAgeSweep, type AgeGroups } from "@/lib/scenarios/dependency";
import { formatCompact, formatNumber, formatSigned } from "@/lib/format";
import { downloadText } from "@/lib/csv";
import { brand } from "@/config/brand";
import { SCENARIOS, type ScenarioId } from "@/content/scenarios";
import { CountrySearch } from "@/components/ui/CountrySearch";
import { ErrorState, LoadingBlock, Notice, StatusBadge } from "@/components/ui/States";

export function ScenarioLab() {
  const params = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();
  const s = (SCENARIOS.find((x) => x.id === params.get("s"))?.id ?? "electricity-mix") as ScenarioId;
  return (
    <div>
      <div role="tablist" aria-label="Scenarios" className="flex flex-wrap gap-1 border-b border-line">
        {SCENARIOS.map((x) => (
          <button key={x.id} role="tab" id={`st-${x.id}`} aria-selected={s === x.id} aria-controls={`sp-${x.id}`} className="-mb-px border-b-2 border-transparent px-4 py-2.5 text-sm text-ink-3 hover:text-ink aria-selected:border-blue aria-selected:text-ink" onClick={() => router.replace(`${pathname}?s=${x.id}`, { scroll: false })}>
            {x.title}
          </button>
        ))}
      </div>
      <div role="tabpanel" id={`sp-${s}`} aria-labelledby={`st-${s}`} className="pt-8">
        {s === "electricity-mix" && <ElectricityScenario />}
        {s === "trade-exposure" && <TradeScenario />}
        {s === "dependency-ratio" && <DependencyScenario />}
      </div>
    </div>
  );
}

function Panel({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="panel p-5" aria-label={title}>
      <h3 className="eyebrow mb-4">{title}</h3>
      {children}
    </section>
  );
}

function exportScenario(id: string, payload: unknown) {
  downloadText(`${brand.exportFilePrefix}-scenario-${id}-${new Date().toISOString().slice(0, 10)}.json`, JSON.stringify({ product: brand.fullName, scenario: id, generated: new Date().toISOString(), disclaimer: "Deterministic educational calculation; not a forecast.", ...(payload as object) }, null, 2), "application/json");
}

/* ───────────────────────── Electricity mix ───────────────────────── */
const SOURCE_FIELDS: Record<ElecSource, string> = {
  coal: "energy.coal_share_elec",
  gas: "energy.gas_share_elec",
  oil: "energy.oil_share_elec",
  nuclear: "energy.nuclear_share_elec",
  hydro: "energy.hydro_share_elec",
  solar: "energy.solar_share_elec",
  wind: "energy.wind_share_elec",
  bio_other: "energy.other_renewables_share_elec",
};
const SOURCES = Object.keys(SOURCE_FIELDS) as ElecSource[];
const DEFAULT_FACTORS = Object.fromEntries(EMISSION_FACTORS.map((f) => [f.source, f.factor])) as Record<ElecSource, number>;

function ElectricityScenario() {
  const data = useAsync(async (s) => {
    const [entities, ...arts] = await Promise.all([loadEntities(s), ...SOURCES.map((k) => loadIndicator(SOURCE_FIELDS[k], s)), loadIndicator("environment.carbon_intensity_elec", s)]);
    return { entities: entities as Entity[], arts: arts.slice(0, SOURCES.length), reported: arts[SOURCES.length] };
  }, []);
  const [country, setCountry] = useState("ind");
  const [adjusted, setAdjusted] = useState<Mix | null>(null);
  const [factors, setFactors] = useState(DEFAULT_FACTORS);

  const baseline = useMemo(() => {
    if (data.status !== "ready") return null;
    const { arts } = data.data;
    const years = arts[0].years;
    for (let i = years.length - 1; i >= 0; i--) {
      const vals = arts.map((a) => a.series[country]?.[i] ?? null);
      if (vals.every((v) => v !== null)) {
        const mix = Object.fromEntries(SOURCES.map((k, j) => [k, vals[j] as number])) as Mix;
        return { year: years[i], mix, sum: sumShares(mix), reported: data.data.reported.series[country]?.[data.data.reported.years.indexOf(years[i])] ?? null };
      }
    }
    return null;
  }, [data.status, data.data, country]);

  if (data.status === "error") return <ErrorState title="Baseline data failed to load" detail={data.error.message} onRetry={data.retry} />;
  if (data.status === "loading") return <LoadingBlock className="h-96" />;
  const names = new Map(data.data.entities.map((e) => [e.id, e.name]));
  const baseMix = baseline ? (Math.abs(baseline.sum - 100) <= 0.5 ? baseline.mix : null) : null;
  const working = adjusted ?? baseMix;
  const errors = working ? validateMix(working) : [];
  const baseI = baseMix ? weightedIntensity(baseMix, factors) : null;
  const adjI = working && !errors.length ? weightedIntensity(working, factors) : null;
  const marg = working && !errors.length ? marginalEffects(working, factors) : null;
  const band = working && !errors.length ? factorSensitivity(working, factors, 0.25) : null;

  return (
    <div className="space-y-6">
      <Notice>
        <strong className="font-medium text-ink">Formula:</strong> <span className="tabular">intensity = Σ(shareᵢ × factorᵢ) ÷ 100</span>, in lifecycle gCO₂e per kWh of electricity generated. Baseline shares are reported data (Ember via OWID); emission factors are IPCC AR5 median lifecycle values unless marked illustrative. This concerns electricity only — not total energy and not national emissions.
      </Notice>
      <div className="grid gap-6 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
        <Panel title="Baseline">
          <p className="text-lg font-medium text-ink">{names.get(country)}</p>
          <div className="mt-2 max-w-xs">
            <CountrySearch entities={data.data.entities} onSelect={(e) => (setCountry(e.id), setAdjusted(null))} compact label="Choose a country" placeholder="Choose another country…" />
          </div>
          {!baseline ? (
            <p className="mt-4 text-sm text-amber">No year has a complete reported generation mix for {names.get(country)}. Choose another country.</p>
          ) : (
            <div className="mt-4 text-sm">
              <p className="text-ink-3">
                Latest complete mix: <span className="tabular text-ink">{baseline.year}</span> <StatusBadge status="observed" /> · shares sum to <span className="tabular">{baseline.sum.toFixed(1)}%</span>
              </p>
              {!baseMix && <p className="mt-2 text-amber">Reported shares do not sum to 100% within tolerance, so the factual baseline cannot be computed. You can still enter an adjusted mix.</p>}
              {baseline.reported !== null && (
                <p className="mt-2 text-xs text-ink-3">
                  Ember-reported carbon intensity for {baseline.year}: <span className="tabular text-ink-2">{formatNumber(baseline.reported, 0)} gCO₂e/kWh</span> (independent check; Ember&apos;s factors and coverage differ from this model).
                </p>
              )}
            </div>
          )}
        </Panel>
        <Panel title="Results">
          <dl className="grid grid-cols-3 gap-4">
            <div>
              <dt className="text-xs text-ink-3">Baseline</dt>
              <dd className="tabular mt-1 text-2xl text-ink">{baseI !== null ? formatNumber(baseI, 0) : "—"}</dd>
            </div>
            <div>
              <dt className="text-xs text-ink-3">Adjusted</dt>
              <dd className="tabular mt-1 text-2xl text-ink">{adjI !== null ? formatNumber(adjI, 0) : "—"}</dd>
            </div>
            <div>
              <dt className="text-xs text-ink-3">Change</dt>
              <dd className="tabular mt-1 text-2xl text-ink">{adjI !== null && baseI !== null ? formatSigned(adjI - baseI, 0) : "—"}</dd>
            </div>
          </dl>
          <p className="mt-2 text-xs text-ink-3">gCO₂e/kWh, lifecycle. {band && `If every factor were 25% lower or higher, the adjusted result would range ${formatNumber(band[0], 0)}–${formatNumber(band[1], 0)}.`}</p>
          {errors.length > 0 && (
            <p role="alert" className="mt-3 text-sm text-amber">
              {errors.join(" ")}
            </p>
          )}
        </Panel>
      </div>
      {working && (
        <Panel title="Adjust the mix">
          <div className="overflow-x-auto">
            <table className="data-table">
              <thead>
                <tr>
                  <th scope="col">Source</th>
                  <th scope="col" className="num">
                    Baseline %
                  </th>
                  <th scope="col">Adjusted share</th>
                  <th scope="col" className="num">
                    Factor (gCO₂e/kWh)
                  </th>
                  <th scope="col" className="num">
                    Effect of +1 pt
                  </th>
                </tr>
              </thead>
              <tbody>
                {EMISSION_FACTORS.map((f) => (
                  <tr key={f.source}>
                    <th scope="row" className="font-normal text-ink">
                      {f.label}
                      {f.basis === "illustrative" && <span className="ml-2 text-xs text-amber">illustrative factor</span>}
                    </th>
                    <td className="num text-ink-3">{baseMix ? formatNumber(baseMix[f.source], 1) : "—"}</td>
                    <td>
                      <div className="flex items-center gap-2">
                        <input type="range" min={0} max={100} step={0.5} value={working[f.source]} aria-label={`${f.label} adjusted share`} className="w-32" onChange={(e) => setAdjusted({ ...working, [f.source]: Number(e.target.value) })} />
                        <input type="number" min={0} max={100} step={0.1} value={Number(working[f.source].toFixed(1))} aria-label={`${f.label} adjusted share, percent`} className="field !w-20 tabular" onChange={(e) => setAdjusted({ ...working, [f.source]: Number(e.target.value) })} />
                      </div>
                    </td>
                    <td className="num">
                      <input type="number" min={0} max={2000} value={factors[f.source]} aria-label={`${f.label} emission factor`} title={f.note} className="field !w-24 tabular text-right" onChange={(e) => setFactors({ ...factors, [f.source]: Math.max(0, Number(e.target.value)) })} />
                    </td>
                    <td className="num text-ink-3">{marg ? formatSigned(marg[f.source], 1) : "—"}</td>
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr>
                  <th scope="row" className="text-left font-medium">
                    Total
                  </th>
                  <td className="num">{baseMix ? formatNumber(sumShares(baseMix), 1) : "—"}</td>
                  <td className={`tabular px-3 ${Math.abs(sumShares(working) - 100) > 0.5 ? "text-amber" : "text-ink"}`}>{formatNumber(sumShares(working), 1)}%</td>
                  <td colSpan={2} />
                </tr>
              </tfoot>
            </table>
          </div>
          <div className="mt-4 flex flex-wrap gap-2">
            <button type="button" className="btn btn-secondary btn-sm" onClick={() => setAdjusted(normaliseMix(working))} disabled={sumShares(working) <= 0}>
              Normalise to 100%
            </button>
            <button type="button" className="btn btn-ghost btn-sm" onClick={() => (setAdjusted(null), setFactors(DEFAULT_FACTORS))}>
              Reset
            </button>
            <button type="button" className="btn btn-ghost btn-sm" disabled={adjI === null} onClick={() => exportScenario("electricity-mix", { country, baselineYear: baseline?.year, baselineMix: baseMix, adjustedMix: working, factors, factorBasis: EMISSION_FACTORS, results: { baseline: baseI, adjusted: adjI, sensitivity25pct: band } })}>
              Export assumptions &amp; results
            </button>
          </div>
          <p className="mt-4 text-xs leading-relaxed text-ink-3">
            Limitations: lifecycle factors vary by technology vintage, fuel quality and location; the &quot;bio &amp; other&quot; category applies a biomass factor to geothermal and other renewables; imports/exports of electricity are ignored; results are not predictions of real emissions.
          </p>
        </Panel>
      )}
    </div>
  );
}

/* ───────────────────────── Trade exposure ───────────────────────── */
function TradeScenario() {
  const [baseline, setBaseline] = useState(50_000_000_000);
  const [shock, setShock] = useState(10);
  const [total, setTotal] = useState<number | "">(400_000_000_000);
  let result: ReturnType<typeof computeTradeExposure> | null = null;
  let error: string | null = null;
  try {
    result = computeTradeExposure({ baselineValue: baseline, shockFraction: shock / 100, totalExports: total === "" ? null : total });
  } catch (e) {
    error = e instanceof ScenarioInputError ? e.message : String(e);
  }
  return (
    <div className="space-y-6">
      <Notice tone="caution">
        <strong className="font-medium text-ink">Illustrative inputs.</strong> No bilateral trade dataset is ingested in this release, so the factual-baseline mode is unavailable and every value below is user-entered. The model computes <span className="tabular">exposure = baseline × shock</span> — direct arithmetic exposure only. It does not estimate GDP, employment, prices or substitution effects.
      </Notice>
      <div className="grid gap-6 lg:grid-cols-2">
        <Panel title="Assumptions">
          <div className="space-y-4">
            <div>
              <label htmlFor="tx-b" className="label">
                Baseline bilateral flow (US$, illustrative)
              </label>
              <input id="tx-b" type="number" min={0} className="field tabular" value={baseline} onChange={(e) => setBaseline(Number(e.target.value))} />
            </div>
            <div>
              <label htmlFor="tx-s" className="label">
                Share of flow disrupted: <span className="tabular text-ink">{shock}%</span>
              </label>
              <input id="tx-s" type="range" min={0} max={100} step={1} value={shock} onChange={(e) => setShock(Number(e.target.value))} className="w-full" />
            </div>
            <div>
              <label htmlFor="tx-t" className="label">
                Reporter&apos;s total exports (US$, optional, illustrative)
              </label>
              <input id="tx-t" type="number" min={0} className="field tabular" value={total} onChange={(e) => setTotal(e.target.value === "" ? "" : Number(e.target.value))} />
            </div>
            <div className="flex gap-2">
              <button type="button" className="btn btn-ghost btn-sm" onClick={() => (setBaseline(50_000_000_000), setShock(10), setTotal(400_000_000_000))}>
                Reset
              </button>
              <button type="button" className="btn btn-ghost btn-sm" disabled={!result} onClick={() => exportScenario("trade-exposure", { mode: "illustrative", inputs: { baseline, shockFraction: shock / 100, totalExports: total === "" ? null : total }, results: result })}>
                Export assumptions &amp; results
              </button>
            </div>
          </div>
        </Panel>
        <Panel title="Results">
          {error ? (
            <p role="alert" className="text-sm text-amber">
              {error}
            </p>
          ) : (
            result && (
              <>
                <dl className="grid grid-cols-2 gap-4">
                  <div>
                    <dt className="text-xs text-ink-3">Directly exposed value</dt>
                    <dd className="tabular mt-1 text-2xl text-ink">US${formatCompact(result.exposure, 2)}</dd>
                  </div>
                  <div>
                    <dt className="text-xs text-ink-3">Remaining flow</dt>
                    <dd className="tabular mt-1 text-2xl text-ink">US${formatCompact(result.remaining, 2)}</dd>
                  </div>
                  <div className="col-span-2">
                    <dt className="text-xs text-ink-3">Exposure as share of total exports</dt>
                    <dd className="tabular mt-1 text-lg text-ink">{result.shareOfTotalExports === null ? "Not computed (no total exports given)" : `${formatNumber(result.shareOfTotalExports, 2)}%`}</dd>
                  </div>
                </dl>
                <h4 className="eyebrow mb-2 mt-6">Sensitivity</h4>
                <table className="data-table">
                  <thead>
                    <tr>
                      <th scope="col">Disruption</th>
                      <th scope="col" className="num">
                        Exposed value
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {result.sensitivity.map((r) => (
                      <tr key={r.fraction}>
                        <td>{r.fraction * 100}%</td>
                        <td className="num">US${formatCompact(r.exposure, 2)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </>
            )
          )}
        </Panel>
      </div>
    </div>
  );
}

/* ───────────────────────── Dependency ratio ───────────────────────── */
const ILLUSTRATIVE_GROUPS: AgeGroups = { young: 25_000_000, working: 65_000_000, old: 10_000_000 };

function DependencyScenario() {
  const [groups, setGroups] = useState<AgeGroups>(ILLUSTRATIVE_GROUPS);
  const [chg, setChg] = useState<Record<keyof AgeGroups, number>>({ young: 0, working: 0, old: 0 });
  let base: ReturnType<typeof dependencyRatios> | null = null;
  let adj: ReturnType<typeof dependencyRatios> | null = null;
  let err: string | null = null;
  try {
    base = dependencyRatios(groups);
    adj = dependencyRatios(adjustGroups(groups, chg));
  } catch (e) {
    err = (e as Error).message;
  }
  const sweep = !err ? oldAgeSweep(adjustGroups(groups, { young: chg.young, working: chg.working })) : [];
  const maxS = Math.max(1, ...sweep.map((s) => s.total ?? 0));
  const labels: Record<keyof AgeGroups, string> = { young: "Ages 0–14", working: "Ages 15–64", old: "Ages 65+" };
  return (
    <div className="space-y-6">
      <Notice tone="caution">
        <strong className="font-medium text-ink">Illustrative inputs.</strong> World Bank age-group population series are registered but were not acquired for this release, so the default values are illustrative round numbers, not any country&apos;s data. Formula: <span className="tabular">(P₀₋₁₄ + P₆₅₊) ÷ P₁₅₋₆₄ × 100</span>. An age-based proxy: it says nothing about labour-force participation, productivity or public finances.
      </Notice>
      <div className="grid gap-6 lg:grid-cols-2">
        <Panel title="Inputs and adjustments">
          <div className="space-y-5">
            {(Object.keys(labels) as (keyof AgeGroups)[]).map((k) => (
              <div key={k} className="grid grid-cols-[1fr_1fr] items-end gap-3">
                <div>
                  <label htmlFor={`dp-${k}`} className="label">
                    {labels[k]} (people)
                  </label>
                  <input id={`dp-${k}`} type="number" min={0} className="field tabular" value={groups[k]} onChange={(e) => setGroups({ ...groups, [k]: Number(e.target.value) })} />
                </div>
                <div>
                  <label htmlFor={`dc-${k}`} className="label">
                    Change: <span className="tabular text-ink">{formatSigned(chg[k], 0)}%</span>
                  </label>
                  <input id={`dc-${k}`} type="range" min={-50} max={100} step={5} value={chg[k]} onChange={(e) => setChg({ ...chg, [k]: Number(e.target.value) })} className="w-full" />
                </div>
              </div>
            ))}
            <div className="flex gap-2">
              <button type="button" className="btn btn-ghost btn-sm" onClick={() => (setGroups(ILLUSTRATIVE_GROUPS), setChg({ young: 0, working: 0, old: 0 }))}>
                Reset
              </button>
              <button type="button" className="btn btn-ghost btn-sm" disabled={!!err} onClick={() => exportScenario("dependency-ratio", { mode: "illustrative", inputs: groups, changesPct: chg, results: { baseline: base, adjusted: adj, oldAgeSweep: sweep } })}>
                Export assumptions &amp; results
              </button>
            </div>
          </div>
        </Panel>
        <Panel title="Results">
          {err ? (
            <p role="alert" className="text-sm text-amber">
              {err}
            </p>
          ) : (
            <>
              <table className="data-table">
                <thead>
                  <tr>
                    <th scope="col">Ratio (per 100 working-age)</th>
                    <th scope="col" className="num">
                      Baseline
                    </th>
                    <th scope="col" className="num">
                      Adjusted
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {(["total", "youth", "oldAge"] as const).map((k) => (
                    <tr key={k}>
                      <th scope="row" className="font-normal">
                        {k === "total" ? "Total dependency" : k === "youth" ? "Youth dependency" : "Old-age dependency"}
                      </th>
                      <td className="num">{base?.[k] === null ? "Undefined (no working-age population)" : formatNumber(base?.[k] ?? null, 1)}</td>
                      <td className="num">{adj?.[k] === null ? "Undefined" : formatNumber(adj?.[k] ?? null, 1)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <h4 className="eyebrow mb-2 mt-6">Sensitivity to the 65+ population</h4>
              <ul className="space-y-1.5" aria-label="Total dependency ratio by change in population aged 65 and over">
                {sweep.map((s) => (
                  <li key={s.pct} className="grid grid-cols-[3.5rem_1fr_3.5rem] items-center gap-2 text-xs">
                    <span className="tabular text-ink-3">{formatSigned(s.pct, 0)}%</span>
                    <span className="h-2 rounded-sm bg-sunken">
                      <span className="block h-2 rounded-sm bg-amber" style={{ width: `${((s.total ?? 0) / maxS) * 100}%` }} />
                    </span>
                    <span className="tabular text-right text-ink">{s.total === null ? "—" : formatNumber(s.total, 1)}</span>
                  </li>
                ))}
              </ul>
            </>
          )}
        </Panel>
      </div>
    </div>
  );
}
