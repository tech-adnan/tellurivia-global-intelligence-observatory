/**
 * Typed URL search-parameter contracts for shareable analytical state (Directive §11, §31).
 * Parsing is defensive: unknown indicators, invalid ids and out-of-range years fall back to
 * defaults instead of throwing, and the returned `issues` list is surfaced to the user.
 */
export type ViewMode = "globe" | "map";

export interface ExplorerState {
  indicator: string;
  year: number | null; // null = latest available
  entity: string | null;
  mode: ViewMode;
  overlay: string | null; // institution id for membership overlay
}

export interface ParseContext {
  indicatorIds: Set<string>;
  entityIds: Set<string>;
  overlayIds: Set<string>;
  yearRange: [number, number];
  defaultIndicator: string;
}

const ID_RE = /^[a-z0-9-]{2,24}$/;

export function parseExplorerState(params: URLSearchParams, ctx: ParseContext): { state: ExplorerState; issues: string[] } {
  const issues: string[] = [];
  let indicator = params.get("i") ?? ctx.defaultIndicator;
  if (!ctx.indicatorIds.has(indicator)) {
    if (params.has("i")) issues.push(`Unknown indicator “${truncate(indicator)}” — showing the default.`);
    indicator = ctx.defaultIndicator;
  }
  let year: number | null = null;
  const y = params.get("y");
  if (y !== null) {
    const n = Number(y);
    if (Number.isInteger(n) && n >= ctx.yearRange[0] && n <= ctx.yearRange[1]) year = n;
    else issues.push(`Year “${truncate(y)}” is outside ${ctx.yearRange[0]}–${ctx.yearRange[1]} — showing the latest year.`);
  }
  let entity: string | null = params.get("c");
  if (entity !== null && (!ID_RE.test(entity) || !ctx.entityIds.has(entity))) {
    issues.push(`Unknown country code “${truncate(entity)}”.`);
    entity = null;
  }
  const m = params.get("m");
  const mode: ViewMode = m === "map" ? "map" : "globe";
  let overlay = params.get("o");
  if (overlay !== null && !ctx.overlayIds.has(overlay)) {
    issues.push(`Unknown relationship overlay “${truncate(overlay)}”.`);
    overlay = null;
  }
  return { state: { indicator, year, entity, mode, overlay }, issues };
}

export function serializeExplorerState(s: ExplorerState, defaultIndicator: string): string {
  const p = new URLSearchParams();
  if (s.indicator !== defaultIndicator) p.set("i", s.indicator);
  if (s.year !== null) p.set("y", String(s.year));
  if (s.entity) p.set("c", s.entity);
  if (s.mode !== "globe") p.set("m", s.mode);
  if (s.overlay) p.set("o", s.overlay);
  const q = p.toString();
  return q ? `?${q}` : "";
}

/** Comparison workspace: ?c=ind,chn,usa&i=indicator&mode=common|latest&y=2020 */
export interface CompareState {
  entities: string[];
  indicator: string;
  mode: "latest" | "common";
  year: number | null;
}

export function parseCompareState(params: URLSearchParams, ctx: ParseContext & { defaultEntities: string[] }): { state: CompareState; issues: string[] } {
  const issues: string[] = [];
  const raw = (params.get("c") ?? "").split(",").map((s) => s.trim().toLowerCase()).filter(Boolean);
  const entities: string[] = [];
  for (const id of raw) {
    if (!ID_RE.test(id) || !ctx.entityIds.has(id)) issues.push(`Unknown country code “${truncate(id)}” ignored.`);
    else if (!entities.includes(id)) entities.push(id);
  }
  if (entities.length > 4) {
    issues.push("At most four countries can be compared; extra entries were dropped.");
    entities.length = 4;
  }
  let indicator = params.get("i") ?? ctx.defaultIndicator;
  if (!ctx.indicatorIds.has(indicator)) {
    if (params.has("i")) issues.push(`Unsupported indicator “${truncate(indicator)}” — showing the default.`);
    indicator = ctx.defaultIndicator;
  }
  const mode = params.get("mode") === "common" ? "common" : "latest";
  const yn = Number(params.get("y"));
  const year = params.has("y") && Number.isInteger(yn) && yn >= ctx.yearRange[0] && yn <= ctx.yearRange[1] ? yn : null;
  return { state: { entities: raw.length ? entities : ctx.defaultEntities, indicator, mode, year }, issues };
}

export function serializeCompareState(s: CompareState): string {
  const p = new URLSearchParams();
  p.set("c", s.entities.join(","));
  p.set("i", s.indicator);
  if (s.mode === "common") p.set("mode", "common");
  if (s.year !== null) p.set("y", String(s.year));
  return `?${p.toString()}`;
}

function truncate(s: string) {
  return s.length > 32 ? s.slice(0, 32) + "…" : s;
}
