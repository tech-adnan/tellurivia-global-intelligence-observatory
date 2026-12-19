/**
 * Source registry (Directive §14, §15). Every source lists its official access method,
 * licence and attribution. "Candidate" sources are registered even when this environment
 * cannot reach them so that the catalog shows the honest acquisition state.
 */
export interface SourceDef {
  id: string;
  organization: string;
  dataset: string;
  url: string;
  license: string;
  licenseUrl: string | null;
  attribution: string;
  accessMethod: string;
  updateFrequency: string | null;
  /** Files to download for snapshot-based sources. */
  files?: { name: string; url: string }[];
}

export const SOURCES: SourceDef[] = [
  {
    id: "owid-co2",
    organization: "Our World in Data",
    dataset: "CO₂ and Greenhouse Gas Emissions dataset (owid/co2-data)",
    url: "https://github.com/owid/co2-data",
    license: "CC BY 4.0",
    licenseUrl: "https://creativecommons.org/licenses/by/4.0/",
    attribution:
      "Our World in Data, CO₂ and Greenhouse Gas Emissions dataset, compiling Global Carbon Budget, Jones et al., Maddison Project Database, UN WPP and other sources (see per-indicator citations).",
    accessMethod: "Versioned CSV and codebook published in the official owid/co2-data GitHub repository (raw.githubusercontent.com).",
    updateFrequency: "Typically annual, following the Global Carbon Budget release",
    files: [
      { name: "owid-co2-data.csv", url: "https://raw.githubusercontent.com/owid/co2-data/master/owid-co2-data.csv" },
      { name: "owid-co2-codebook.csv", url: "https://raw.githubusercontent.com/owid/co2-data/master/owid-co2-codebook.csv" },
    ],
  },
  {
    id: "owid-energy",
    organization: "Our World in Data",
    dataset: "Energy dataset (owid/energy-data)",
    url: "https://github.com/owid/energy-data",
    license: "CC BY 4.0",
    licenseUrl: "https://creativecommons.org/licenses/by/4.0/",
    attribution:
      "Our World in Data, Energy dataset, compiling Ember, Energy Institute Statistical Review of World Energy, U.S. EIA and other sources (see per-indicator citations).",
    accessMethod: "Versioned CSV and codebook published in the official owid/energy-data GitHub repository (raw.githubusercontent.com).",
    updateFrequency: "Typically annual, following the Energy Institute Statistical Review and Ember releases",
    files: [
      { name: "owid-energy-data.csv", url: "https://raw.githubusercontent.com/owid/energy-data/master/owid-energy-data.csv" },
      { name: "owid-energy-codebook.csv", url: "https://raw.githubusercontent.com/owid/energy-data/master/owid-energy-codebook.csv" },
    ],
  },
  {
    id: "world-bank-wdi",
    organization: "World Bank",
    dataset: "World Development Indicators (WDI)",
    url: "https://data.worldbank.org/",
    license: "CC BY 4.0 (World Bank Open Data terms; some series carry third-party restrictions noted in series metadata)",
    licenseUrl: "https://datacatalog.worldbank.org/public-licenses#cc-by",
    attribution: "World Bank, World Development Indicators.",
    accessMethod: "World Bank Indicators API v2 (https://api.worldbank.org/v2/), JSON, paginated.",
    updateFrequency: "Quarterly releases; series-specific",
  },
  {
    id: "un-comtrade",
    organization: "United Nations Statistics Division",
    dataset: "UN Comtrade — bilateral merchandise trade (HS, TOTAL)",
    url: "https://comtradeplus.un.org/",
    license: "UN Comtrade terms of use (redistribution conditions to be confirmed before publication)",
    licenseUrl: null,
    attribution: "United Nations Statistics Division, UN Comtrade database.",
    accessMethod: "UN Comtrade API (https://comtradeapi.un.org/), public preview endpoint (≤500 records/call) or subscription key.",
    updateFrequency: "Continuous as countries report",
  },
  {
    id: "natural-earth",
    organization: "Natural Earth",
    dataset: "Admin 0 – Countries, 1:50m, v4.1.0 (via world-atlas TopoJSON 2.0.2)",
    url: "https://www.naturalearthdata.com/downloads/50m-cultural-vectors/",
    license: "Public domain (Natural Earth); world-atlas packaging ISC",
    licenseUrl: "https://www.naturalearthdata.com/about/terms-of-use/",
    attribution: "Made with Natural Earth. TopoJSON packaging by Mike Bostock (world-atlas).",
    accessMethod: "npm package world-atlas@2.0.2 (countries-50m.json), pinned in pnpm-lock.yaml.",
    updateFrequency: "Irregular",
  },
  {
    id: "mledoze-countries",
    organization: "mledoze/countries contributors",
    dataset: "World countries in JSON (region, subregion, codes, area)",
    url: "https://github.com/mledoze/countries",
    license: "ODbL 1.0",
    licenseUrl: "https://opendatacommons.org/licenses/odbl/1.0/",
    attribution: "Country codes and regional classification from mledoze/countries (ODbL).",
    accessMethod: "npm package world-countries@5.1.0, pinned in pnpm-lock.yaml.",
    updateFrequency: "Irregular",
  },
  {
    id: "tellurivia-editorial",
    organization: "TELLURIVIA editorial",
    dataset: "Institutional memberships register",
    url: "https://github.com/tech-adnan/tellurivia-global-intelligence-observatory/blob/main/src/content/institutions.ts",
    license: "Project content; facts sourced from each institution's official member page",
    licenseUrl: null,
    attribution: "Compiled by TELLURIVIA editorial from official institutional sources listed per institution.",
    accessMethod: "Manually curated, source-linked TypeScript register reviewed on the date shown.",
    updateFrequency: "Reviewed per release",
  },
];
