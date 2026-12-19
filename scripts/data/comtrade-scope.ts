/**
 * Documented reporter subset for the bilateral trade adapter (Directive §14: "If full global
 * bilateral trade coverage is impractical, deliver a documented subset with clear coverage labels").
 * Reporter codes are UN M49 numeric codes as used by UN Comtrade.
 */
export const COMTRADE_REPORTERS = [
  { iso3: "USA", m49: "842" },
  { iso3: "CHN", m49: "156" },
  { iso3: "DEU", m49: "276" },
  { iso3: "JPN", m49: "392" },
  { iso3: "IND", m49: "699" },
  { iso3: "GBR", m49: "826" },
  { iso3: "FRA", m49: "251" },
  { iso3: "BRA", m49: "76" },
  { iso3: "KOR", m49: "410" },
  { iso3: "ZAF", m49: "710" },
  { iso3: "IDN", m49: "360" },
  { iso3: "MEX", m49: "484" },
] as const;
