/**
 * Sourced historical annotations for the timeline (Directive §25). They mark temporal context
 * only: appearing near a change in a series does NOT imply that the event caused it.
 */
export const ANNOTATIONS = [
  { year: 2005, label: "Kyoto Protocol enters into force (16 Feb 2005)", source: "https://unfccc.int/kyoto_protocol", domains: ["environment", "energy"] },
  { year: 2015, label: "Paris Agreement adopted (12 Dec 2015)", source: "https://unfccc.int/process-and-meetings/the-paris-agreement", domains: ["environment", "energy"] },
  { year: 2020, label: "WHO characterises COVID-19 as a pandemic (11 Mar 2020)", source: "https://www.who.int/director-general/speeches/detail/who-director-general-s-opening-remarks-at-the-media-briefing-on-covid-19---11-march-2020", domains: ["economy", "trade", "energy", "environment", "demographics", "technology"] },
] as const;
