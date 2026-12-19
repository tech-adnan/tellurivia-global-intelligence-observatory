/**
 * Institutional memberships register (Directive §13F, §24). Cross-cutting contextual layer —
 * NOT a scored domain and NOT a numeric trade edge. Membership years are the year the
 * membership took effect. Compiled from each institution's official member page; the
 * `reviewedAt` date records when this register was last compiled. Facts should be re-checked
 * against `sourceUrl` at each release (see docs/data/institutions.md).
 */
import type { Institution, Membership } from "@/lib/data/schemas";

const REVIEWED = "2026-12-19";

export const INSTITUTIONS: Institution[] = [
  { id: "eu", name: "European Union", shortName: "EU", kind: "economic-union", description: "Political and economic union with a single market and customs union. Years for founding members reflect the European Economic Community (1958).", sourceUrl: "https://european-union.europa.eu/principles-countries-history/eu-countries_en", reviewedAt: REVIEWED },
  { id: "oecd", name: "Organisation for Economic Co-operation and Development", shortName: "OECD", kind: "intergovernmental-forum", description: "Intergovernmental organisation for economic policy co-operation and statistical standards.", sourceUrl: "https://www.oecd.org/en/about/members-partners.html", reviewedAt: REVIEWED },
  { id: "g7", name: "Group of Seven", shortName: "G7", kind: "intergovernmental-forum", description: "Informal forum of seven advanced economies; the EU also participates.", sourceUrl: "https://international.gc.ca/world-monde/international_relations-relations_internationales/g7/index.aspx?lang=eng", reviewedAt: REVIEWED },
  { id: "g20", name: "Group of Twenty", shortName: "G20", kind: "intergovernmental-forum", description: "Forum of 19 countries plus the European Union and the African Union (country members listed here).", sourceUrl: "https://www.dfat.gov.au/trade/organisations/g20", reviewedAt: REVIEWED },
  { id: "asean", name: "Association of Southeast Asian Nations", shortName: "ASEAN", kind: "regional-organization", description: "Regional organisation for economic, political and security co-operation in Southeast Asia.", sourceUrl: "https://asean.org/", reviewedAt: REVIEWED },
  { id: "usmca", name: "United States–Mexico–Canada Agreement", shortName: "USMCA", kind: "trade-agreement", description: "Free trade agreement in force since 1 July 2020, succeeding NAFTA (1994). Year shown is the year the current agreement entered into force.", sourceUrl: "https://ustr.gov/trade-agreements/free-trade-agreements/united-states-mexico-canada-agreement", reviewedAt: REVIEWED },
  { id: "mercosur", name: "Southern Common Market", shortName: "Mercosur", kind: "trade-agreement", description: "South American customs union founded by the Treaty of Asunción (1991).", sourceUrl: "https://www.mercosur.int/en/?p=3790", reviewedAt: REVIEWED },
  { id: "gcc", name: "Gulf Cooperation Council", shortName: "GCC", kind: "regional-organization", description: "Regional political and economic union of six Gulf states, founded 1981.", sourceUrl: "https://gcc-sg.org/en/AboutUs", reviewedAt: REVIEWED },
  { id: "opec", name: "Organization of the Petroleum Exporting Countries", shortName: "OPEC", kind: "commodity-organization", description: "Intergovernmental organisation of petroleum-exporting countries. Current members only; prior memberships noted where relevant.", sourceUrl: "https://www.opec.org/", reviewedAt: REVIEWED },
];

const m = (institutionId: string, entityId: string, since: number, until: number | null = null, note: string | null = null): Membership => ({ institutionId, entityId, since, until, note });

export const MEMBERSHIPS: Membership[] = [
  // EU
  ...["bel", "fra", "deu", "ita", "lux", "nld"].map((c) => m("eu", c, 1958, null, "Founding member of the European Economic Community.")),
  ...["dnk", "irl"].map((c) => m("eu", c, 1973)),
  m("eu", "gbr", 1973, 2020, "Withdrew on 31 January 2020."),
  m("eu", "grc", 1981),
  ...["prt", "esp"].map((c) => m("eu", c, 1986)),
  ...["aut", "fin", "swe"].map((c) => m("eu", c, 1995)),
  ...["cyp", "cze", "est", "hun", "lva", "ltu", "mlt", "pol", "svk", "svn"].map((c) => m("eu", c, 2004)),
  ...["bgr", "rou"].map((c) => m("eu", c, 2007)),
  m("eu", "hrv", 2013),
  // OECD (year of deposit of instrument of ratification / accession)
  ...["aut", "bel", "can", "dnk", "fra", "deu", "grc", "isl", "irl", "lux", "nld", "nor", "prt", "esp", "swe", "che", "tur", "gbr", "usa"].map((c) => m("oecd", c, 1961)),
  m("oecd", "ita", 1962),
  m("oecd", "jpn", 1964),
  m("oecd", "fin", 1969),
  m("oecd", "aus", 1971),
  m("oecd", "nzl", 1973),
  m("oecd", "mex", 1994),
  m("oecd", "cze", 1995),
  ...["hun", "pol", "kor"].map((c) => m("oecd", c, 1996)),
  m("oecd", "svk", 2000),
  ...["chl", "svn", "isr", "est"].map((c) => m("oecd", c, 2010)),
  m("oecd", "lva", 2016),
  m("oecd", "ltu", 2018),
  m("oecd", "col", 2020),
  m("oecd", "cri", 2021),
  // G7
  ...["fra", "deu", "ita", "jpn", "gbr", "usa"].map((c) => m("g7", c, 1975)),
  m("g7", "can", 1976),
  // G20 (country members; finance-ministers' forum established 1999)
  ...["arg", "aus", "bra", "can", "chn", "fra", "deu", "ind", "idn", "ita", "jpn", "mex", "rus", "sau", "zaf", "kor", "tur", "gbr", "usa"].map((c) => m("g20", c, 1999)),
  // ASEAN
  ...["idn", "mys", "phl", "sgp", "tha"].map((c) => m("asean", c, 1967, null, "Founding member (Bangkok Declaration).")),
  m("asean", "brn", 1984),
  m("asean", "vnm", 1995),
  ...["lao", "mmr"].map((c) => m("asean", c, 1997)),
  m("asean", "khm", 1999),
  m("asean", "tls", 2025, null, "Admitted as the eleventh member in October 2025."),
  // USMCA
  ...["usa", "mex", "can"].map((c) => m("usmca", c, 2020, null, "Previously NAFTA members from 1994.")),
  // Mercosur
  ...["arg", "bra", "pry", "ury"].map((c) => m("mercosur", c, 1991, null, "Founding state party.")),
  m("mercosur", "ven", 2012, null, "Suspended since 2016; listed for completeness, not as an active participant."),
  m("mercosur", "bol", 2024, null, "Full state party after completion of the accession protocol."),
  // GCC
  ...["bhr", "kwt", "omn", "qat", "sau", "are"].map((c) => m("gcc", c, 1981, null, "Founding member.")),
  // OPEC (current members)
  ...["irn", "irq", "kwt", "sau", "ven"].map((c) => m("opec", c, 1960, null, "Founding member.")),
  m("opec", "lby", 1962),
  m("opec", "are", 1967, null, "Joined as Abu Dhabi; membership transferred to the UAE."),
  m("opec", "dza", 1969),
  m("opec", "nga", 1971),
  m("opec", "gab", 2016, null, "Earlier membership 1975–1995; rejoined 2016."),
  m("opec", "gnq", 2017),
  m("opec", "cog", 2018),
];
