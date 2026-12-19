import type { DomainId } from "@/lib/data/schemas";

/** Domain explainers (Directive §23). Definitional, sourced framing; numbers come from data at build. */
export const SYSTEM_CONTENT: Record<DomainId, { intro: string[]; distinctions: { term: string; text: string }[]; related: DomainId[]; featured: string; trendEntities: string[] }> = {
  economy: {
    intro: [
      "Economic output is the most cited and most misread family of indicators. The same economy can look very different depending on whether output is measured in nominal US dollars, in constant prices, or adjusted for differences in price levels.",
      "This release publishes the Maddison Project's long-run GDP series in constant 2011 international dollars (PPP), via Our World in Data. World Bank nominal, real-growth and current-PPP series are registered and will appear once acquired.",
    ],
    distinctions: [
      { term: "Nominal", text: "Current prices converted at market exchange rates. Moves with inflation and currency swings." },
      { term: "Real", text: "Constant prices: removes inflation so that growth over time reflects volume changes." },
      { term: "PPP", text: "Adjusted for differences in price levels between countries; better for comparing living standards, worse for comparing purchasing power in world markets." },
    ],
    related: ["trade", "energy", "demographics"],
    featured: "economy.gdp_per_capita_ppp_maddison",
    trendEntities: ["agg-world", "ind", "chn", "usa", "deu", "bra"],
  },
  trade: {
    intro: [
      "Trade links production in one place with consumption in another. Measuring it well requires care: exports reported by one country rarely match the imports reported by its partner, goods and services are recorded differently, and bilateral flows must never be added to both sides of the same transaction.",
      "In this release, trade analysis rests on emissions embedded in trade (Global Carbon Budget) and documented trade-agreement memberships. Aggregate World Bank trade series and UN Comtrade bilateral flows are registered but could not be acquired from the build environment.",
    ],
    distinctions: [
      { term: "Merchandise vs services", text: "Goods crossing borders versus services such as transport, tourism and finance. Totals that include both are labelled 'goods and services'." },
      { term: "Bilateral vs aggregate", text: "Flows between a specific pair of countries versus a country's total trade with the world." },
      { term: "Value vs embedded emissions", text: "Embedded-emissions indicators measure CO₂ released to make traded goods — not their monetary value." },
    ],
    related: ["economy", "environment", "energy"],
    featured: "trade.co2_embedded_net_share",
    trendEntities: ["usa", "chn", "gbr", "deu", "ind", "jpn"],
  },
  energy: {
    intro: [
      "Energy systems differ in how much energy societies use, which sources supply it, and how electricity — one important carrier among several — is generated.",
      "Data combine the Energy Institute Statistical Review, U.S. EIA international data and Ember electricity data, compiled by Our World in Data.",
    ],
    distinctions: [
      { term: "Electricity vs total energy", text: "Electricity is one part of final energy use. A high renewable share of electricity does not imply a high renewable share of total energy." },
      { term: "Production vs consumption", text: "Energy produced domestically versus energy consumed; the difference is net trade in fuels and electricity." },
      { term: "Substitution method", text: "Primary-energy figures count non-fossil electricity as the fossil input that would be needed to generate it." },
    ],
    related: ["environment", "economy", "technology"],
    featured: "energy.renewables_share_elec",
    trendEntities: ["agg-world", "chn", "usa", "ind", "deu", "bra"],
  },
  demographics: {
    intro: [
      "Population size, growth and age structure shape demand for food, energy, housing, education and care. Demographic indicators describe populations; they do not determine political or economic outcomes.",
      "Population estimates in this release come from Our World in Data's compilation, which uses the UN World Population Prospects. Years from 2024 onward are projections and are labelled as such.",
    ],
    distinctions: [
      { term: "Counts vs rates", text: "Totals (people) versus rates (per cent per year, births per woman). Rates are comparable across country sizes; counts are not." },
      { term: "Estimates vs projections", text: "Estimates reconstruct the past from censuses and registers; projections are model-based scenarios of the future." },
    ],
    related: ["economy", "energy", "environment"],
    featured: "demographics.population_growth",
    trendEntities: ["agg-world", "ind", "chn", "nga", "usa", "jpn"],
  },
  technology: {
    intro: [
      "Technology and infrastructure indicators are mostly proxies: subscriptions, users and spending stand in for capabilities that are hard to observe directly.",
      "Registered series come from the World Bank's World Development Indicators (ITU, UNESCO UIS). They could not be acquired from the build environment for this release, so this domain currently explains its indicators without showing values.",
    ],
    distinctions: [
      { term: "Direct vs proxy", text: "Internet use from household surveys is closer to a direct observation; subscription counts are proxies affected by multiple SIMs and shared connections." },
      { term: "Denominators", text: "Per-100-people measures use total population, so they understate household access where connections are shared." },
    ],
    related: ["economy", "energy", "demographics"],
    featured: "wb.IT.NET.USER.ZS",
    trendEntities: [],
  },
  environment: {
    intro: [
      "Emissions accounting depends on what is counted and where. Territorial emissions occur inside a country's borders; consumption-based emissions follow goods to the final consumer.",
      "CO₂ data come from the Global Carbon Budget; greenhouse-gas totals including land use come from Jones et al.; grid carbon intensity from Ember — all compiled by Our World in Data.",
    ],
    distinctions: [
      { term: "Territorial vs consumption", text: "Production inside borders versus consumption by residents, including imports. Never compared without stating which." },
      { term: "CO₂ vs all greenhouse gases", text: "CO₂-only series exclude methane and nitrous oxide; GHG totals convert them to CO₂-equivalents over 100 years." },
      { term: "Observed vs projected", text: "All series here are historical estimates; the latest year may be preliminary. No projections are shown in this domain." },
    ],
    related: ["energy", "trade", "economy"],
    featured: "environment.co2_per_capita",
    trendEntities: ["agg-world", "usa", "chn", "ind", "deu", "gbr"],
  },
};
