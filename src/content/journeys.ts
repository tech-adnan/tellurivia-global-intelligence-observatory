/**
 * Guided intelligence journeys (Directive §27). Narrative text makes only qualitative,
 * definitional claims; every number on screen is computed from the published artifacts at
 * render time and labelled with its year and source. Editorial content by TELLURIVIA.
 */
export type ChapterVisual =
  | { kind: "map"; indicator: string; focus: [number, number] }
  | { kind: "lines"; indicator: string; entities: string[] }
  | { kind: "pair"; indicators: [string, string]; entities: string[] }
  | { kind: "mix"; entities: string[] }
  | { kind: "members"; institutions: string[]; focus: [number, number] }
  | { kind: "note" };

export interface Chapter {
  id: string;
  title: string;
  body: string[];
  visual: ChapterVisual;
  takeaway?: string;
}

export interface Journey {
  slug: string;
  title: string;
  summary: string;
  published: string;
  revised: string;
  chapters: Chapter[];
  related: { href: string; label: string }[];
}

export const JOURNEYS: Journey[] = [
  {
    slug: "how-trade-connects-economies",
    title: "How global trade connects economies",
    summary: "Goods carry more than value across borders. Follow the emissions embedded in trade, the gap between production and consumption accounts, and the institutions that bind trading partners.",
    published: "2026-12-19",
    revised: "2026-12-19",
    related: [
      { href: "/systems/trade/", label: "Trade system" },
      { href: "/relationships/", label: "Relationships workspace" },
      { href: "/scenarios/?s=trade-exposure", label: "Trade exposure scenario" },
    ],
    chapters: [
      {
        id: "embedded",
        title: "Emissions travel with goods",
        body: [
          "When a country imports steel, electronics or clothing, the emissions released to make them were counted where the factory stands — not where the product is used.",
          "The Global Carbon Budget estimates this flow with multi-regional input–output models. A positive value means a country consumes more emissions through imports than it emits making exports; a negative value means it is a net exporter of embedded emissions.",
        ],
        visual: { kind: "map", indicator: "trade.co2_embedded_net_share", focus: [20, 30] },
        takeaway: "Blue countries are net exporters of embedded CO₂; amber countries are net importers.",
      },
      {
        id: "two-ledgers",
        title: "Two ledgers: production and consumption",
        body: [
          "Territorial accounts count what is emitted inside borders. Consumption accounts re-assign emissions to the final consumer. Neither is 'correct' — they answer different questions.",
          "Compare the two series for large economies. Where the consumption line sits above the territorial line, part of that country's footprint is produced abroad.",
        ],
        visual: { kind: "pair", indicators: ["environment.co2", "environment.consumption_co2"], entities: ["usa", "chn", "gbr", "deu", "ind"] },
        takeaway: "The gap between the two bars is the net emissions embedded in that country's trade.",
      },
      {
        id: "blocs",
        title: "Institutions that bind trading partners",
        body: [
          "Customs unions and free-trade agreements lower barriers among their members. Their memberships are documented, dated facts.",
          "Membership does not, on its own, measure how much members trade with each other — that requires bilateral flow data.",
        ],
        visual: { kind: "members", institutions: ["eu", "usmca", "mercosur", "asean"], focus: [0, 20] },
      },
      {
        id: "limits",
        title: "What this release cannot yet show",
        body: [
          "Bilateral merchandise trade — who sells how much to whom — comes from UN Comtrade. The adapter is implemented, but the source was not reachable from the build environment for this release, so no bilateral values are shown anywhere in TELLURIVIA.",
          "Aggregate export, import and trade-openness series from the World Bank are registered and will appear automatically once acquired. Until then, trade-related analysis here is limited to embedded emissions and institutional memberships.",
        ],
        visual: { kind: "note" },
      },
    ],
  },
  {
    slug: "how-energy-systems-differ",
    title: "How energy systems differ",
    summary: "Energy use per person varies enormously, electricity mixes follow geography and policy, and renewable shares are changing at very different speeds.",
    published: "2026-12-19",
    revised: "2026-12-19",
    related: [
      { href: "/systems/energy/", label: "Energy system" },
      { href: "/scenarios/?s=electricity-mix", label: "Electricity mix scenario" },
      { href: "/compare/?c=fra,pol,nor,ind&i=environment.carbon_intensity_elec", label: "Compare grid intensity" },
    ],
    chapters: [
      {
        id: "per-person",
        title: "Energy use per person",
        body: [
          "Primary energy per person spans more than an order of magnitude between countries, which is why this map uses a logarithmic colour scale.",
          "Primary energy here uses the substitution method: electricity from non-fossil sources is counted as the fossil fuel that would be needed to produce it.",
        ],
        visual: { kind: "map", indicator: "energy.energy_per_capita", focus: [10, 25] },
      },
      {
        id: "mixes",
        title: "Electricity mixes follow geography and policy",
        body: [
          "Hydropower depends on rivers and terrain, nuclear on long-term policy choices, coal on domestic reserves and legacy infrastructure.",
          "These countries were chosen to show contrasting mixes, not to rank them. Shares are of electricity generation only — not of total energy use.",
        ],
        visual: { kind: "mix", entities: ["nor", "fra", "pol", "bra", "ind", "zaf"] },
      },
      {
        id: "pace",
        title: "Renewable shares change at different speeds",
        body: [
          "The share of electricity from renewables has risen in many systems since 2000, but from very different starting points and at different rates.",
          "Hover the chart to read exact values; breaks would indicate years without observations.",
        ],
        visual: { kind: "lines", indicator: "energy.renewables_share_elec", entities: ["agg-world", "chn", "deu", "ind", "usa", "bra"] },
      },
      {
        id: "intensity",
        title: "What a kilowatt-hour emits",
        body: [
          "Carbon intensity combines the mix and the emission factor of each source into one figure: lifecycle grams of CO₂-equivalent per kilowatt-hour generated.",
          "Use the scenario laboratory to see how shifting a mix changes this weighted average.",
        ],
        visual: { kind: "map", indicator: "environment.carbon_intensity_elec", focus: [60, 20] },
      },
    ],
  },
  {
    slug: "how-demographic-change-varies",
    title: "How demographic change varies across countries",
    summary: "Population size, growth and trajectories differ sharply between regions. Explore observed estimates and see clearly where projections begin.",
    published: "2026-12-19",
    revised: "2026-12-19",
    related: [
      { href: "/systems/demographics/", label: "Demographics system" },
      { href: "/scenarios/?s=dependency-ratio", label: "Dependency ratio scenario" },
      { href: "/timeline/?i=demographics.population_growth", label: "Growth timeline" },
    ],
    chapters: [
      {
        id: "size",
        title: "Where people live",
        body: [
          "Population is concentrated in a small number of very large countries; a logarithmic scale keeps smaller countries readable.",
          "Values from 2024 onward are UN World Population Prospects projections and are labelled as projected wherever they appear.",
        ],
        visual: { kind: "map", indicator: "demographics.population", focus: [80, 20] },
      },
      {
        id: "growth",
        title: "Growth is slowing — unevenly",
        body: [
          "Annual growth is computed by TELLURIVIA from consecutive population values. It is never computed across a gap in the data.",
          "Some countries are growing quickly while others have begun to shrink. Growth reflects births, deaths and migration together; it does not by itself explain social or economic outcomes.",
        ],
        visual: { kind: "map", indicator: "demographics.population_growth", focus: [20, 5] },
      },
      {
        id: "trajectories",
        title: "Diverging trajectories",
        body: [
          "Comparing trajectories shows how differently countries have changed since 2000. Lines are drawn from the same source compilation for comparability.",
        ],
        visual: { kind: "lines", indicator: "demographics.population", entities: ["ind", "chn", "nga", "usa", "jpn", "deu"] },
      },
      {
        id: "structure",
        title: "Age structure: what comes next",
        body: [
          "The age-dependency ratio relates children and older people to the working-age population. Age-group series from the World Bank are registered but were not reachable from the build environment for this release.",
          "The dependency scenario in the laboratory works with clearly labelled illustrative inputs until those series are acquired.",
        ],
        visual: { kind: "note" },
      },
    ],
  },
];
