/**
 * Canonical indicator registry (Directive §18, §19). Shared by the data pipeline and the
 * application. Each entry names its source, field, unit, presentation and comparability rules.
 * Source descriptions and citations are taken from the provider codebook at ingestion time
 * (see scripts/data/build.ts); the definitions here are concise editorial summaries.
 */
import type { DomainId, StatusRule } from "./schemas";

export type IndicatorDef = {
  id: string;
  name: string;
  shortName: string;
  domain: DomainId;
  definition: string;
  unit: string;
  unitShort: string;
  precision: number;
  scale: "linear" | "log";
  palette: "sequential" | "diverging";
  divergingMidpoint?: number;
  sourceId: "owid-co2" | "owid-energy" | "world-bank-wdi";
  sourceField: string;
  /** Derived indicators are computed deterministically from other registered fields. */
  derived?: { kind: "ratio"; numerator: string; denominator: string; factor: number } | { kind: "growth"; of: string };
  validRange?: [number, number];
  /**
   * Quantity that cannot be zero for an inhabited entity (total energy use, population, output).
   * A published 0 is treated as an unrecorded value and rejected, never shown as an observation.
   */
  strictlyPositive?: boolean;
  statusRules?: StatusRule[];
  comparability?: string[];
  limitations?: string[];
  perCapitaOf?: string;
  featured?: boolean;
};

const POP_PROJECTION_RULE: StatusRule = {
  fromYear: 2024,
  status: "projected",
  note: "Population values from 2024 onward come from the UN World Population Prospects medium-variant projection as compiled by Our World in Data, not from observed estimates.",
};
const PER_CAPITA_PROJECTED_DENOMINATOR: StatusRule = {
  fromYear: 2024,
  status: "estimated",
  note: "Per-capita value uses a projected population denominator for this year.",
};
const MADDISON_NOTE =
  "Measured in constant 2011 international dollars (PPP) from the Maddison Project Database; not comparable with nominal US-dollar GDP or World Bank PPP series in current or 2021 prices.";
const SUBSTITUTION_NOTE =
  "Primary-energy shares use the substitution method (non-fossil electricity is counted as the fossil input that would be needed to generate it), which differs from the physical-content method used by some agencies.";
const ELEC_VS_ENERGY = "Electricity is only one part of final energy use; electricity shares must not be read as shares of total energy.";
const TERRITORIAL = "Territorial (production-based) emissions: emissions occurring within national borders. Not consumption-based emissions.";

const wb = (
  code: string,
  partial: Omit<IndicatorDef, "sourceId" | "sourceField" | "id"> & { id?: string },
): IndicatorDef => ({
  id: partial.id ?? `wb.${code}`,
  sourceId: "world-bank-wdi",
  sourceField: code,
  ...partial,
});

export const INDICATORS: IndicatorDef[] = [
  // ───────────── Economy ─────────────
  {
    id: "economy.gdp_ppp_maddison",
    name: "GDP, PPP (constant 2011 international $)",
    shortName: "GDP (PPP, 2011 int-$)",
    domain: "economy",
    definition: "Total economic output adjusted for inflation and for differences in price levels between countries.",
    unit: "international-$ in 2011 prices",
    unitShort: "int-$",
    precision: 0,
    scale: "log",
    palette: "sequential",
    sourceId: "owid-co2",
    sourceField: "gdp",
    comparability: [MADDISON_NOTE],
    limitations: ["Coverage ends with the latest Maddison Project release (2022 at time of build).", "Historical PPP benchmarks are revised between releases."],
    featured: true,
    validRange: [0, 1e15],
  },
  {
    id: "economy.gdp_per_capita_ppp_maddison",
    name: "GDP per capita, PPP (constant 2011 international $)",
    shortName: "GDP per capita (PPP)",
    domain: "economy",
    definition: "GDP (Maddison, constant 2011 international $) divided by population, computed by TELLURIVIA.",
    unit: "international-$ per person, 2011 prices",
    unitShort: "int-$/person",
    precision: 0,
    scale: "log",
    palette: "sequential",
    sourceId: "owid-co2",
    sourceField: "gdp",
    derived: { kind: "ratio", numerator: "gdp", denominator: "population", factor: 1 },
    comparability: [MADDISON_NOTE],
    limitations: ["Derived value: numerator and denominator come from different source compilations (Maddison; UN WPP via OWID)."],
    perCapitaOf: "economy.gdp_ppp_maddison",
    featured: true,
    validRange: [0, 1e6],
  },
  wb("NY.GDP.MKTP.CD", { name: "GDP (current US$)", shortName: "GDP (nominal US$)", domain: "economy", definition: "Gross domestic product at purchaser's prices, converted from domestic currencies using single-year official exchange rates.", unit: "current US$", unitShort: "US$", precision: 0, scale: "log", palette: "sequential", comparability: ["Nominal: affected by inflation and exchange-rate movements; not comparable with PPP or constant-price series."], featured: true }),
  wb("NY.GDP.MKTP.KD.ZG", { name: "GDP growth (annual %)", shortName: "Real GDP growth", domain: "economy", definition: "Annual percentage growth rate of GDP at market prices based on constant local currency.", unit: "% per year", unitShort: "%", precision: 1, scale: "linear", palette: "diverging", divergingMidpoint: 0, comparability: ["Real (constant-price) growth; not a level measure."] }),
  wb("NY.GDP.PCAP.CD", { name: "GDP per capita (current US$)", shortName: "GDP per capita (nominal)", domain: "economy", definition: "GDP divided by midyear population, in current US dollars.", unit: "current US$ per person", unitShort: "US$/person", precision: 0, scale: "log", palette: "sequential", perCapitaOf: "wb.NY.GDP.MKTP.CD" }),
  wb("NY.GDP.MKTP.PP.CD", { name: "GDP, PPP (current international $)", shortName: "GDP (PPP, current int-$)", domain: "economy", definition: "GDP converted to international dollars using purchasing power parity rates, in current prices.", unit: "current international $", unitShort: "int-$", precision: 0, scale: "log", palette: "sequential", comparability: ["Current-price PPP; not comparable with the Maddison constant 2011 int-$ series."] }),
  wb("FP.CPI.TOTL.ZG", { name: "Inflation, consumer prices (annual %)", shortName: "Inflation (CPI)", domain: "economy", definition: "Annual percentage change in the cost to the average consumer of acquiring a basket of goods and services.", unit: "% per year", unitShort: "%", precision: 1, scale: "linear", palette: "diverging", divergingMidpoint: 0, limitations: ["Hyperinflation episodes produce extreme outliers; colour scales are clamped and disclosed."] }),
  wb("SL.UEM.TOTL.ZS", { name: "Unemployment, total (% of labour force, modelled ILO estimate)", shortName: "Unemployment", domain: "economy", definition: "Share of the labour force without work but available for and seeking employment (ILO modelled estimate).", unit: "% of labour force", unitShort: "%", precision: 1, scale: "linear", palette: "sequential", statusRules: [{ fromYear: 1990, status: "modelled", note: "ILO modelled estimates, not direct national survey observations." }] }),

  // ───────────── Trade ─────────────
  wb("NE.EXP.GNFS.CD", { name: "Exports of goods and services (current US$)", shortName: "Exports (goods & services)", domain: "trade", definition: "Value of all goods and market services provided to the rest of the world.", unit: "current US$", unitShort: "US$", precision: 0, scale: "log", palette: "sequential", comparability: ["Aggregate goods AND services; not bilateral and not merchandise-only."], featured: true }),
  wb("NE.IMP.GNFS.CD", { name: "Imports of goods and services (current US$)", shortName: "Imports (goods & services)", domain: "trade", definition: "Value of all goods and market services received from the rest of the world.", unit: "current US$", unitShort: "US$", precision: 0, scale: "log", palette: "sequential", comparability: ["Aggregate goods AND services; not bilateral and not merchandise-only."] }),
  wb("NE.TRD.GNFS.ZS", { name: "Trade (% of GDP)", shortName: "Trade openness", domain: "trade", definition: "Sum of exports and imports of goods and services as a share of GDP.", unit: "% of GDP", unitShort: "% GDP", precision: 1, scale: "linear", palette: "sequential", limitations: ["Re-export hubs can exceed 100% of GDP; this does not indicate a data error."], featured: true }),
  wb("BX.KLT.DINV.WD.GD.ZS", { name: "Foreign direct investment, net inflows (% of GDP)", shortName: "FDI net inflows", domain: "trade", definition: "Net inflows of investment to acquire a lasting management interest, as a share of GDP.", unit: "% of GDP", unitShort: "% GDP", precision: 1, scale: "linear", palette: "diverging", divergingMidpoint: 0, limitations: ["Net flows can be negative (disinvestment); financial-centre pass-through flows distort values."] }),
  {
    id: "trade.co2_embedded_net_share",
    name: "Net CO₂ emissions embedded in trade (% of territorial emissions)",
    shortName: "CO₂ embedded in trade",
    domain: "trade",
    definition:
      "Net CO₂ emitted abroad to produce imported goods minus CO₂ emitted domestically for exports, as a share of territorial emissions. Positive = net importer of embedded emissions.",
    unit: "% of territorial CO₂",
    unitShort: "%",
    precision: 1,
    scale: "linear",
    palette: "diverging",
    divergingMidpoint: 0,
    sourceId: "owid-co2",
    sourceField: "trade_co2_share",
    comparability: ["Measures emissions embodied in trade, not the monetary value of trade.", "Derived from multi-regional input–output modelling; coverage is limited to countries in the Global Carbon Budget consumption dataset."],
    statusRules: [{ fromYear: 1990, status: "modelled", note: "Consumption-based accounts are modelled from input–output tables." }],
    featured: true,
  },

  // ───────────── Energy ─────────────
  { id: "energy.primary_energy_consumption", name: "Primary energy consumption", shortName: "Primary energy", domain: "energy", definition: "Total primary energy consumed, all sources.", unit: "terawatt-hours", unitShort: "TWh", precision: 0, scale: "log", palette: "sequential", sourceId: "owid-energy", strictlyPositive: true, sourceField: "primary_energy_consumption", comparability: [SUBSTITUTION_NOTE], featured: true },
  { id: "energy.energy_per_capita", name: "Primary energy consumption per capita", shortName: "Energy per capita", domain: "energy", definition: "Primary energy consumption divided by population.", unit: "kilowatt-hours per person", unitShort: "kWh/person", precision: 0, scale: "log", palette: "sequential", sourceId: "owid-energy", strictlyPositive: true, sourceField: "energy_per_capita", comparability: [SUBSTITUTION_NOTE], perCapitaOf: "energy.primary_energy_consumption", statusRules: [PER_CAPITA_PROJECTED_DENOMINATOR], featured: true },
  { id: "energy.energy_per_gdp", name: "Energy intensity of GDP", shortName: "Energy intensity", domain: "energy", definition: "Primary energy consumption per unit of GDP (Maddison, 2011 int-$).", unit: "kilowatt-hours per international-$", unitShort: "kWh/int-$", precision: 2, scale: "linear", palette: "sequential", sourceId: "owid-energy", sourceField: "energy_per_gdp", comparability: [MADDISON_NOTE, SUBSTITUTION_NOTE] },
  { id: "energy.electricity_generation", name: "Electricity generation", shortName: "Electricity generation", domain: "energy", definition: "Total electricity generated, all sources.", unit: "terawatt-hours", unitShort: "TWh", precision: 1, scale: "log", palette: "sequential", sourceId: "owid-energy", sourceField: "electricity_generation", comparability: [ELEC_VS_ENERGY] },
  { id: "energy.electricity_demand", name: "Electricity demand", shortName: "Electricity demand", domain: "energy", definition: "Electricity generation plus net imports.", unit: "terawatt-hours", unitShort: "TWh", precision: 1, scale: "log", palette: "sequential", sourceId: "owid-energy", sourceField: "electricity_demand", comparability: [ELEC_VS_ENERGY] },
  { id: "energy.per_capita_electricity", name: "Electricity generation per capita", shortName: "Electricity per capita", domain: "energy", definition: "Electricity generation divided by population.", unit: "kilowatt-hours per person", unitShort: "kWh/person", precision: 0, scale: "log", palette: "sequential", sourceId: "owid-energy", sourceField: "per_capita_electricity", perCapitaOf: "energy.electricity_generation", statusRules: [PER_CAPITA_PROJECTED_DENOMINATOR] },
  { id: "energy.renewables_share_elec", name: "Renewables share of electricity", shortName: "Renewable electricity", domain: "energy", definition: "Share of electricity generated from hydropower, solar, wind, bioenergy and other renewables.", unit: "% of electricity generation", unitShort: "%", precision: 1, scale: "linear", palette: "sequential", sourceId: "owid-energy", sourceField: "renewables_share_elec", comparability: [ELEC_VS_ENERGY], validRange: [0, 100], featured: true },
  { id: "energy.low_carbon_share_elec", name: "Low-carbon share of electricity", shortName: "Low-carbon electricity", domain: "energy", definition: "Share of electricity from renewables plus nuclear.", unit: "% of electricity generation", unitShort: "%", precision: 1, scale: "linear", palette: "sequential", sourceId: "owid-energy", sourceField: "low_carbon_share_elec", comparability: [ELEC_VS_ENERGY], validRange: [0, 100] },
  { id: "energy.coal_share_elec", name: "Coal share of electricity", shortName: "Coal electricity", domain: "energy", definition: "Share of electricity generated from coal.", unit: "% of electricity generation", unitShort: "%", precision: 1, scale: "linear", palette: "sequential", sourceId: "owid-energy", sourceField: "coal_share_elec", validRange: [0, 100] },
  { id: "energy.gas_share_elec", name: "Gas share of electricity", shortName: "Gas electricity", domain: "energy", definition: "Share of electricity generated from natural gas.", unit: "% of electricity generation", unitShort: "%", precision: 1, scale: "linear", palette: "sequential", sourceId: "owid-energy", sourceField: "gas_share_elec", validRange: [0, 100] },
  { id: "energy.oil_share_elec", name: "Oil share of electricity", shortName: "Oil electricity", domain: "energy", definition: "Share of electricity generated from oil.", unit: "% of electricity generation", unitShort: "%", precision: 1, scale: "linear", palette: "sequential", sourceId: "owid-energy", sourceField: "oil_share_elec", validRange: [0, 100] },
  { id: "energy.nuclear_share_elec", name: "Nuclear share of electricity", shortName: "Nuclear electricity", domain: "energy", definition: "Share of electricity generated from nuclear power.", unit: "% of electricity generation", unitShort: "%", precision: 1, scale: "linear", palette: "sequential", sourceId: "owid-energy", sourceField: "nuclear_share_elec", validRange: [0, 100] },
  { id: "energy.hydro_share_elec", name: "Hydropower share of electricity", shortName: "Hydro electricity", domain: "energy", definition: "Share of electricity generated from hydropower.", unit: "% of electricity generation", unitShort: "%", precision: 1, scale: "linear", palette: "sequential", sourceId: "owid-energy", sourceField: "hydro_share_elec", validRange: [0, 100] },
  { id: "energy.solar_share_elec", name: "Solar share of electricity", shortName: "Solar electricity", domain: "energy", definition: "Share of electricity generated from solar power.", unit: "% of electricity generation", unitShort: "%", precision: 1, scale: "linear", palette: "sequential", sourceId: "owid-energy", sourceField: "solar_share_elec", validRange: [0, 100] },
  { id: "energy.wind_share_elec", name: "Wind share of electricity", shortName: "Wind electricity", domain: "energy", definition: "Share of electricity generated from wind power.", unit: "% of electricity generation", unitShort: "%", precision: 1, scale: "linear", palette: "sequential", sourceId: "owid-energy", sourceField: "wind_share_elec", validRange: [0, 100] },
  { id: "energy.other_renewables_share_elec", name: "Bioenergy and other renewables share of electricity", shortName: "Bio & other renewables", domain: "energy", definition: "Share of electricity from bioenergy, geothermal, wave and tidal sources.", unit: "% of electricity generation", unitShort: "%", precision: 1, scale: "linear", palette: "sequential", sourceId: "owid-energy", sourceField: "other_renewables_share_elec", validRange: [0, 100] },
  { id: "energy.renewables_share_energy", name: "Renewables share of primary energy", shortName: "Renewables (primary energy)", domain: "energy", definition: "Share of primary energy from renewable sources.", unit: "% of primary energy", unitShort: "%", precision: 1, scale: "linear", palette: "sequential", sourceId: "owid-energy", sourceField: "renewables_share_energy", comparability: [SUBSTITUTION_NOTE], validRange: [0, 100] },
  { id: "energy.fossil_share_energy", name: "Fossil fuels share of primary energy", shortName: "Fossil (primary energy)", domain: "energy", definition: "Share of primary energy from coal, oil and gas.", unit: "% of primary energy", unitShort: "%", precision: 1, scale: "linear", palette: "sequential", sourceId: "owid-energy", sourceField: "fossil_share_energy", comparability: [SUBSTITUTION_NOTE], validRange: [0, 100] },
  { id: "energy.net_elec_imports_share_demand", name: "Net electricity imports (% of demand)", shortName: "Net electricity imports", domain: "energy", definition: "Electricity imports minus exports as a share of electricity demand. Negative = net exporter.", unit: "% of electricity demand", unitShort: "%", precision: 1, scale: "linear", palette: "diverging", divergingMidpoint: 0, sourceId: "owid-energy", sourceField: "net_elec_imports_share_demand" },
  wb("EG.ELC.ACCS.ZS", { name: "Access to electricity (% of population)", shortName: "Electricity access", domain: "energy", definition: "Share of population with access to electricity.", unit: "% of population", unitShort: "%", precision: 1, scale: "linear", palette: "sequential", validRange: [0, 100], statusRules: [{ fromYear: 1990, status: "estimated", note: "Survey-based estimates with model interpolation for non-survey years (World Bank / IEA tracking SDG7)." }] }),
  wb("EG.FEC.RNEW.ZS", { name: "Renewable energy consumption (% of total final energy consumption)", shortName: "Renewables (final energy)", domain: "energy", definition: "Share of renewable energy in total final energy consumption.", unit: "% of final energy", unitShort: "%", precision: 1, scale: "linear", palette: "sequential", validRange: [0, 100], comparability: ["Includes traditional biomass; high values in low-income countries often reflect traditional fuel use rather than modern renewables."] }),

  // ───────────── Demographics ─────────────
  { id: "demographics.population", name: "Population", shortName: "Population", domain: "demographics", definition: "Total resident population at mid-year.", unit: "people", unitShort: "people", precision: 0, scale: "log", palette: "sequential", sourceId: "owid-co2", sourceField: "population", statusRules: [POP_PROJECTION_RULE], featured: true },
  { id: "demographics.population_growth", name: "Population growth (annual %)", shortName: "Population growth", domain: "demographics", definition: "Year-on-year percentage change in population, computed by TELLURIVIA from consecutive annual values.", unit: "% per year", unitShort: "%", precision: 2, scale: "linear", palette: "diverging", divergingMidpoint: 0, sourceId: "owid-co2", sourceField: "population", derived: { kind: "growth", of: "population" }, statusRules: [POP_PROJECTION_RULE], limitations: ["Computed only where both consecutive years are present; never across gaps."] },
  wb("SP.URB.TOTL.IN.ZS", { name: "Urban population (% of total)", shortName: "Urban share", domain: "demographics", definition: "Share of people living in urban areas as defined by national statistical offices.", unit: "% of population", unitShort: "%", precision: 1, scale: "linear", palette: "sequential", validRange: [0, 100], comparability: ["National definitions of 'urban' differ substantially."] }),
  wb("SP.DYN.LE00.IN", { name: "Life expectancy at birth (years)", shortName: "Life expectancy", domain: "demographics", definition: "Years a newborn would live if prevailing mortality patterns stayed the same throughout life.", unit: "years", unitShort: "yrs", precision: 1, scale: "linear", palette: "sequential", featured: true }),
  wb("SP.DYN.TFRT.IN", { name: "Fertility rate, total (births per woman)", shortName: "Fertility rate", domain: "demographics", definition: "Births a woman would have if she lived to the end of her childbearing years at current age-specific fertility rates.", unit: "births per woman", unitShort: "births/woman", precision: 2, scale: "linear", palette: "sequential" }),
  wb("SP.POP.DPND", { name: "Age dependency ratio (% of working-age population)", shortName: "Dependency ratio", domain: "demographics", definition: "Ratio of people younger than 15 or older than 64 to the working-age population (15–64).", unit: "% of working-age population", unitShort: "%", precision: 1, scale: "linear", palette: "sequential", limitations: ["Age-based proxy; does not measure actual economic dependency or labour-force participation."] }),
  wb("SP.POP.0014.TO", { name: "Population ages 0–14, total", shortName: "Population 0–14", domain: "demographics", definition: "Total population aged 0 to 14.", unit: "people", unitShort: "people", precision: 0, scale: "log", palette: "sequential" }),
  wb("SP.POP.1564.TO", { name: "Population ages 15–64, total", shortName: "Population 15–64", domain: "demographics", definition: "Total population aged 15 to 64.", unit: "people", unitShort: "people", precision: 0, scale: "log", palette: "sequential" }),
  wb("SP.POP.65UP.TO", { name: "Population ages 65 and above, total", shortName: "Population 65+", domain: "demographics", definition: "Total population aged 65 and older.", unit: "people", unitShort: "people", precision: 0, scale: "log", palette: "sequential" }),
  wb("EN.POP.DNST", { name: "Population density (people per km² of land area)", shortName: "Population density", domain: "demographics", definition: "Midyear population divided by land area.", unit: "people per km²", unitShort: "people/km²", precision: 1, scale: "log", palette: "sequential" }),

  // ───────────── Technology ─────────────
  wb("IT.NET.USER.ZS", { name: "Individuals using the Internet (% of population)", shortName: "Internet use", domain: "technology", definition: "Share of individuals who used the Internet from any location in the last three months (ITU).", unit: "% of population", unitShort: "%", precision: 1, scale: "linear", palette: "sequential", validRange: [0, 100], comparability: ["Survey-based where available; ITU estimates otherwise."], featured: true }),
  wb("IT.CEL.SETS.P2", { name: "Mobile cellular subscriptions (per 100 people)", shortName: "Mobile subscriptions", domain: "technology", definition: "Subscriptions to a public mobile telephone service per 100 people.", unit: "subscriptions per 100 people", unitShort: "per 100", precision: 1, scale: "linear", palette: "sequential", comparability: ["Counts subscriptions (SIM cards), not people; values above 100 reflect multiple SIMs per person. A proxy for access, not a direct measure."] }),
  wb("IT.NET.BBND.P2", { name: "Fixed broadband subscriptions (per 100 people)", shortName: "Fixed broadband", domain: "technology", definition: "Fixed subscriptions to high-speed public Internet (≥256 kbit/s) per 100 people.", unit: "subscriptions per 100 people", unitShort: "per 100", precision: 1, scale: "linear", palette: "sequential", comparability: ["Per-capita denominator: households share subscriptions, so values understate household access."] }),
  wb("GB.XPD.RSDV.GD.ZS", { name: "Research and development expenditure (% of GDP)", shortName: "R&D expenditure", domain: "technology", definition: "Gross domestic expenditure on research and development as a share of GDP (UNESCO UIS).", unit: "% of GDP", unitShort: "% GDP", precision: 2, scale: "linear", palette: "sequential", limitations: ["Sparse and irregular reporting for many countries."] }),

  // ───────────── Environment ─────────────
  { id: "environment.co2", name: "Annual CO₂ emissions (territorial)", shortName: "CO₂ emissions", domain: "environment", definition: "Annual CO₂ emissions from fossil fuels and industry, excluding land-use change.", unit: "million tonnes CO₂", unitShort: "Mt", precision: 1, scale: "log", palette: "sequential", sourceId: "owid-co2", sourceField: "co2", comparability: [TERRITORIAL], featured: true },
  { id: "environment.co2_per_capita", name: "CO₂ emissions per capita (territorial)", shortName: "CO₂ per capita", domain: "environment", definition: "Annual territorial CO₂ emissions divided by population.", unit: "tonnes CO₂ per person", unitShort: "t/person", precision: 2, scale: "linear", palette: "sequential", sourceId: "owid-co2", sourceField: "co2_per_capita", comparability: [TERRITORIAL], perCapitaOf: "environment.co2", statusRules: [PER_CAPITA_PROJECTED_DENOMINATOR], featured: true },
  { id: "environment.co2_per_gdp", name: "Carbon intensity of GDP", shortName: "CO₂ per GDP", domain: "environment", definition: "Territorial CO₂ emissions per unit of GDP (2011 int-$).", unit: "kilograms CO₂ per international-$", unitShort: "kg/int-$", precision: 3, scale: "linear", palette: "sequential", sourceId: "owid-co2", sourceField: "co2_per_gdp", comparability: [TERRITORIAL, MADDISON_NOTE] },
  { id: "environment.consumption_co2", name: "Consumption-based CO₂ emissions", shortName: "Consumption CO₂", domain: "environment", definition: "CO₂ emissions adjusted for trade: territorial emissions minus emissions embedded in exports plus emissions embedded in imports.", unit: "million tonnes CO₂", unitShort: "Mt", precision: 1, scale: "log", palette: "sequential", sourceId: "owid-co2", sourceField: "consumption_co2", comparability: ["Consumption-based accounting; do not compare directly with territorial totals without noting the method."], statusRules: [{ fromYear: 1990, status: "modelled", note: "Modelled from multi-regional input–output tables." }] },
  { id: "environment.consumption_co2_per_capita", name: "Consumption-based CO₂ per capita", shortName: "Consumption CO₂ per capita", domain: "environment", definition: "Consumption-based CO₂ emissions divided by population.", unit: "tonnes CO₂ per person", unitShort: "t/person", precision: 2, scale: "linear", palette: "sequential", sourceId: "owid-co2", sourceField: "consumption_co2_per_capita", perCapitaOf: "environment.consumption_co2", statusRules: [{ fromYear: 1990, status: "modelled", note: "Modelled from multi-regional input–output tables." }] },
  { id: "environment.share_global_co2", name: "Share of global CO₂ emissions", shortName: "Share of global CO₂", domain: "environment", definition: "Territorial CO₂ emissions as a share of the global total in the same year.", unit: "% of global CO₂", unitShort: "%", precision: 2, scale: "log", palette: "sequential", sourceId: "owid-co2", sourceField: "share_global_co2", validRange: [0, 100] },
  { id: "environment.cumulative_co2", name: "Cumulative CO₂ emissions", shortName: "Cumulative CO₂", domain: "environment", definition: "Total territorial CO₂ emitted since the first year of available data (excluding land-use change).", unit: "million tonnes CO₂", unitShort: "Mt", precision: 0, scale: "log", palette: "sequential", sourceId: "owid-co2", sourceField: "cumulative_co2", limitations: ["Historical start years differ between countries; historical borders are mapped to present-day countries by the source."] },
  { id: "environment.total_ghg", name: "Total greenhouse gas emissions (incl. land use)", shortName: "Total GHG", domain: "environment", definition: "CO₂, methane and nitrous oxide emissions including land use, in CO₂-equivalents over 100 years.", unit: "million tonnes CO₂e", unitShort: "MtCO₂e", precision: 1, scale: "log", palette: "sequential", sourceId: "owid-co2", sourceField: "total_ghg", statusRules: [{ fromYear: 1850, status: "estimated", note: "Includes land-use-change estimates with large uncertainty." }] },
  { id: "environment.ghg_per_capita", name: "Greenhouse gas emissions per capita (incl. land use)", shortName: "GHG per capita", domain: "environment", definition: "Total greenhouse gas emissions divided by population.", unit: "tonnes CO₂e per person", unitShort: "tCO₂e/person", precision: 2, scale: "linear", palette: "diverging", divergingMidpoint: 0, sourceId: "owid-co2", sourceField: "ghg_per_capita", perCapitaOf: "environment.total_ghg", statusRules: [{ fromYear: 1850, status: "estimated", note: "Includes land-use-change estimates with large uncertainty; values can be negative where land sinks exceed emissions." }] },
  { id: "environment.methane", name: "Methane emissions", shortName: "Methane", domain: "environment", definition: "Methane emissions in CO₂-equivalents over a 100-year timescale.", unit: "million tonnes CO₂e", unitShort: "MtCO₂e", precision: 1, scale: "log", palette: "sequential", sourceId: "owid-co2", sourceField: "methane", statusRules: [{ fromYear: 1850, status: "estimated", note: "Inventory-based estimates." }] },
  { id: "environment.carbon_intensity_elec", name: "Carbon intensity of electricity", shortName: "Grid carbon intensity", domain: "environment", definition: "Lifecycle greenhouse gases emitted per unit of electricity generated.", unit: "grams CO₂e per kilowatt-hour", unitShort: "gCO₂e/kWh", precision: 0, scale: "linear", palette: "sequential", sourceId: "owid-energy", sourceField: "carbon_intensity_elec", comparability: [ELEC_VS_ENERGY], featured: true },
  wb("AG.LND.FRST.ZS", { name: "Forest area (% of land area)", shortName: "Forest area", domain: "environment", definition: "Land under natural or planted stands of trees of at least 5 metres, as a share of land area (FAO).", unit: "% of land area", unitShort: "%", precision: 1, scale: "linear", palette: "sequential", validRange: [0, 100] }),
];

export const INDICATOR_BY_ID = new Map(INDICATORS.map((d) => [d.id, d]));

export const DOMAINS: { id: DomainId; name: string; tagline: string }[] = [
  { id: "economy", name: "Economy", tagline: "Output, prices and labour across national economies." },
  { id: "trade", name: "Trade", tagline: "How economies exchange goods, services and embedded emissions." },
  { id: "energy", name: "Energy", tagline: "How societies generate, consume and transition their energy." },
  { id: "demographics", name: "Demographics", tagline: "Population size, structure and change." },
  { id: "technology", name: "Technology", tagline: "Digital access, connectivity and research investment." },
  { id: "environment", name: "Environment", tagline: "Emissions, carbon intensity and land." },
];

export function domainName(id: DomainId): string {
  return DOMAINS.find((d) => d.id === id)?.name ?? id;
}
