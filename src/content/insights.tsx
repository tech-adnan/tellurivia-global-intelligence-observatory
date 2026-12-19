/**
 * Research insights (Directive §27). Every figure in these articles is computed from the
 * published release artifacts at build time — none is typed by hand — so text and data cannot
 * drift apart. Editorial content by TELLURIVIA; methodology and limitations accompany each piece.
 */
import type { ReactNode } from "react";
import Link from "next/link";
import { getCatalog, getEntities, getIndicatorArtifact } from "@/lib/data/server";
import { fmt } from "@/lib/indicators";
import { median, valueAt } from "@/lib/series";

export interface Insight {
  slug: string;
  title: string;
  summary: string;
  published: string;
  revised: string;
  indicators: string[];
  render: () => { body: ReactNode; methodology: string[]; limitations: string[]; citations: { label: string; url: string }[] };
}

const names = () => new Map(getEntities().map((e) => [e.id, e.name]));
const countryIds = (a: { series: Record<string, unknown> }) => Object.keys(a.series).filter((id) => id !== "agg-world");

/** Latest year in which at least `min` countries have both indicators. */
function commonYear(a: { years: number[]; series: Record<string, (number | null)[]> }, b: { years: number[]; series: Record<string, (number | null)[]> }, min = 50) {
  for (let i = a.years.length - 1; i >= 0; i--) {
    const y = a.years[i];
    const n = countryIds(a).filter((id) => a.series[id][i] !== null && valueAt(b.years, b.series[id], y) !== null).length;
    if (n >= min) return y;
  }
  return null;
}

const OWID_CO2 = { label: "Our World in Data — CO₂ and Greenhouse Gas Emissions dataset (Global Carbon Budget), CC BY 4.0", url: "https://github.com/owid/co2-data" };
const OWID_ENERGY = { label: "Our World in Data — Energy dataset (Ember; Energy Institute Statistical Review), CC BY 4.0", url: "https://github.com/owid/energy-data" };

export const INSIGHTS: Insight[] = [
  {
    slug: "two-ledgers-of-carbon",
    title: "Two ledgers of carbon: where emissions are produced and where they are consumed",
    summary: "Territorial and consumption-based CO₂ accounts tell different stories for trading economies. We compare them for every country with both series.",
    published: "2026-12-19",
    revised: "2026-12-19",
    indicators: ["environment.co2", "environment.consumption_co2"],
    render() {
      const cat = getCatalog();
      const t = getIndicatorArtifact("environment.co2")!;
      const c = getIndicatorArtifact("environment.consumption_co2")!;
      const mt = cat.indicators.find((i) => i.id === "environment.co2")!;
      const n = names();
      const y = commonYear(c, t)!;
      const rows = countryIds(c)
        .map((id) => ({ id, t: valueAt(t.years, t.series[id], y), c: valueAt(c.years, c.series[id], y) }))
        .filter((r): r is { id: string; t: number; c: number } => r.t !== null && r.c !== null && r.t > 0)
        .map((r) => ({ ...r, gap: r.c - r.t, pct: ((r.c - r.t) / r.t) * 100 }));
      const higher = rows.filter((r) => r.gap > 0);
      const byAbs = [...rows].sort((a, b) => b.gap - a.gap);
      const f = fmt(mt);
      const list = (rs: typeof rows) => rs.map((r) => `${n.get(r.id)} (${r.gap > 0 ? "+" : "−"}${f(Math.abs(r.gap))}, ${r.pct > 0 ? "+" : "−"}${Math.abs(r.pct).toFixed(0)}%)`).join("; ");
      return {
        body: (
          <>
            <p>
              Most climate statistics report <strong>territorial</strong> emissions — CO₂ released inside a country&apos;s borders. Consumption-based accounts instead attribute emissions to the country where goods are finally used, adding emissions embedded in imports and subtracting those embedded in exports.
            </p>
            <p>
              In {y}, the most recent year with broad coverage in this release, {rows.length} countries have both series. For {higher.length} of them ({((higher.length / rows.length) * 100).toFixed(0)}%), consumption-based emissions exceed territorial emissions — they are net importers of embedded CO₂.
            </p>
            <h2>The largest gaps in absolute terms</h2>
            <p>Largest net importers of embedded CO₂ (consumption minus territorial): {list(byAbs.slice(0, 5))}.</p>
            <p>Largest net exporters: {list(byAbs.slice(-5).reverse())}.</p>
            <h2>Why it matters for reading the data</h2>
            <p>
              Neither ledger is the &quot;true&quot; footprint. Territorial accounts align with national inventories and policy jurisdiction; consumption accounts reveal how trade links one country&apos;s demand to another&apos;s production. Comparing a country across the two ledgers is informative; comparing one country&apos;s territorial figure with another&apos;s consumption figure is not.
            </p>
            <p>
              Explore the gap for any country in the <Link href="/journeys/how-trade-connects-economies/">trade journey</Link> or compare the two indicators in the <Link href={`/compare/?c=usa,chn,gbr,deu&i=environment.consumption_co2`}>comparison workspace</Link>.
            </p>
          </>
        ),
        methodology: [
          `Values are Global Carbon Budget territorial (fossil and industry, excluding land-use change) and consumption-based CO₂, both in million tonnes, as compiled by Our World in Data, release ${cat.release.releaseId}.`,
          `The comparison year (${y}) is the latest year in which at least 50 countries report both series. Countries are compared only within the same year.`,
          "Gap = consumption − territorial. Percentages are relative to territorial emissions.",
        ],
        limitations: ["Consumption-based emissions are modelled from multi-regional input–output tables and carry larger uncertainty than territorial estimates.", "Coverage of consumption-based accounts is narrower than territorial coverage; small economies are often missing.", "The latest years may be preliminary and revised in later releases."],
        citations: [OWID_CO2, { label: "Global Carbon Budget (Friedlingstein et al.), via OWID codebook", url: "https://globalcarbonbudget.org/" }],
      };
    },
  },
  {
    slug: "electricity-is-not-energy",
    title: "Electricity is not energy: why renewable shares diverge",
    summary: "A country can generate much of its electricity from renewables while its total primary energy remains mostly fossil. We measure the gap across countries.",
    published: "2026-12-19",
    revised: "2026-12-19",
    indicators: ["energy.renewables_share_elec", "energy.renewables_share_energy"],
    render() {
      const cat = getCatalog();
      const e = getIndicatorArtifact("energy.renewables_share_elec")!;
      const p = getIndicatorArtifact("energy.renewables_share_energy")!;
      const n = names();
      const y = commonYear(p, e, 40)!;
      const rows = countryIds(p)
        .map((id) => ({ id, e: valueAt(e.years, e.series[id], y), p: valueAt(p.years, p.series[id], y) }))
        .filter((r): r is { id: string; e: number; p: number } => r.e !== null && r.p !== null)
        .map((r) => ({ ...r, gap: r.e - r.p }));
      const med = median(rows.map((r) => r.gap))!;
      const elecHigher = rows.filter((r) => r.gap > 0).length;
      const top = [...rows].sort((a, b) => b.gap - a.gap).slice(0, 5);
      const wE = valueAt(e.years, e.series["agg-world"], y);
      const wP = valueAt(p.years, p.series["agg-world"], y);
      return {
        body: (
          <>
            <p>
              &quot;Renewable share&quot; is one of the most quoted energy statistics, and one of the most ambiguous. It can refer to electricity generation or to total primary energy — and the two diverge, because electricity is only part of how societies use energy. Transport, industrial heat and buildings still rely heavily on fuels burned directly.
            </p>
            <p>
              In {y}, {rows.length} countries in this release report both measures. In {elecHigher} of them the renewable share of electricity is higher than the renewable share of primary energy; the median gap is {med.toFixed(1)} percentage points.
              {wE !== null && wP !== null && ` For the world as a whole, the figures are ${wE.toFixed(1)}% of electricity and ${wP.toFixed(1)}% of primary energy.`}
            </p>
            <h2>Where the gap is widest</h2>
            <ul>
              {top.map((r) => (
                <li key={r.id}>
                  {n.get(r.id)}: {r.e.toFixed(1)}% of electricity vs {r.p.toFixed(1)}% of primary energy (gap {r.gap.toFixed(1)} points).
                </li>
              ))}
            </ul>
            <h2>Reading the numbers correctly</h2>
            <p>
              A wide gap typically indicates a largely renewable power sector — often hydropower — alongside fossil fuels in transport and industry. A narrow gap can mean either low renewables everywhere or significant renewable use outside electricity. The <Link href="/systems/energy/">energy system page</Link> explains the substitution method used for primary energy.
            </p>
          </>
        ),
        methodology: [
          `Renewable share of electricity (Ember) and renewable share of primary energy (Energy Institute, substitution method), both via Our World in Data, release ${cat.release.releaseId}.`,
          `Comparison year ${y}: the latest year with at least 40 countries reporting both measures. Gap = electricity share − primary-energy share, in percentage points.`,
        ],
        limitations: ["The two measures come from different compilers with different country coverage.", "The substitution method inflates the primary-energy weight of non-fossil electricity relative to the physical-content method; other agencies' figures will differ.", "Primary-energy shares exclude traditional biomass for many countries."],
        citations: [OWID_ENERGY, { label: "Ember — Yearly Electricity Data", url: "https://ember-energy.org/data/yearly-electricity-data/" }, { label: "Energy Institute — Statistical Review of World Energy", url: "https://www.energyinst.org/statistical-review/" }],
      };
    },
  },
  {
    slug: "pace-of-the-power-transition",
    title: "The pace of the power transition, country by country",
    summary: "How has the share of low-carbon electricity changed since 2015? We count where it rose, where it fell, and how solar and wind changed the world mix.",
    published: "2026-12-19",
    revised: "2026-12-19",
    indicators: ["energy.low_carbon_share_elec", "energy.solar_share_elec", "energy.wind_share_elec", "energy.coal_share_elec"],
    render() {
      const cat = getCatalog();
      const lc = getIndicatorArtifact("energy.low_carbon_share_elec")!;
      const so = getIndicatorArtifact("energy.solar_share_elec")!;
      const wi = getIndicatorArtifact("energy.wind_share_elec")!;
      const co = getIndicatorArtifact("energy.coal_share_elec")!;
      const n = names();
      const y0 = 2015;
      let y1 = lc.years[lc.years.length - 1];
      while (y1 > y0 && countryIds(lc).filter((id) => valueAt(lc.years, lc.series[id], y1) !== null).length < 150) y1--;
      const rows = countryIds(lc)
        .map((id) => ({ id, a: valueAt(lc.years, lc.series[id], y0), b: valueAt(lc.years, lc.series[id], y1) }))
        .filter((r): r is { id: string; a: number; b: number } => r.a !== null && r.b !== null)
        .map((r) => ({ ...r, d: r.b - r.a }));
      const up = rows.filter((r) => r.d > 1).length;
      const down = rows.filter((r) => r.d < -1).length;
      const flat = rows.length - up - down;
      const w = (a: typeof lc, y: number) => valueAt(a.years, a.series["agg-world"], y);
      const rise = [...rows].sort((a, b) => b.d - a.d).slice(0, 5);
      return {
        body: (
          <>
            <p>
              Low-carbon electricity — renewables plus nuclear — is the most direct measure of how quickly power systems are moving away from fossil generation. Here we compare {y0} with {y1}, the latest year in this release with at least 150 countries reporting.
            </p>
            <p>
              Of {rows.length} countries with data in both years, the low-carbon share rose by more than one percentage point in {up}, fell by more than one point in {down}, and stayed within ±1 point in {flat}.
            </p>
            <h2>The world mix</h2>
            <p>
              For the world as a whole, solar rose from {w(so, y0)?.toFixed(1)}% to {w(so, y1)?.toFixed(1)}% of electricity, wind from {w(wi, y0)?.toFixed(1)}% to {w(wi, y1)?.toFixed(1)}%, and coal moved from {w(co, y0)?.toFixed(1)}% to {w(co, y1)?.toFixed(1)}% over the same period. Shares can change because a source grows or because total demand grows around it.
            </p>
            <h2>Largest increases in low-carbon share, {y0}–{y1}</h2>
            <ul>
              {rise.map((r) => (
                <li key={r.id}>
                  {n.get(r.id)}: {r.a.toFixed(1)}% → {r.b.toFixed(1)}% (+{r.d.toFixed(1)} points)
                </li>
              ))}
            </ul>
            <p>
              Small systems can shift quickly when a single large plant opens, so large percentage-point changes do not imply large absolute volumes. Explore the full time series in the <Link href="/timeline/?i=energy.low_carbon_share_elec">timeline</Link>.
            </p>
          </>
        ),
        methodology: [`Low-carbon, solar, wind and coal shares of electricity generation from Ember via Our World in Data, release ${cat.release.releaseId}.`, `Changes are differences in percentage points between ${y0} and ${y1}; a ±1 point band is treated as no material change.`],
        limitations: ["Shares are relative: a falling coal share can coincide with rising coal generation when demand grows.", "Latest-year values may be preliminary.", "Hydropower output varies with rainfall, so year-to-year changes in low-carbon share can reflect weather."],
        citations: [OWID_ENERGY, { label: "Ember — Yearly Electricity Data", url: "https://ember-energy.org/data/yearly-electricity-data/" }],
      };
    },
  },
];
