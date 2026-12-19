import type { CatalogIndicator, Entity, Membership } from "./data/schemas";
import { formatValue } from "./format";

/** Latest year whose country coverage is at least `ratio` of the best-covered year. */
export function defaultYear(ind: Pick<CatalogIndicator, "coverage">, ratio = 0.8): number | null {
  const entries = Object.entries(ind.coverage.countriesByYear).map(([y, n]) => [Number(y), n] as const);
  if (!entries.length) return null;
  const max = Math.max(...entries.map((e) => e[1]));
  const ok = entries.filter((e) => e[1] >= max * ratio).map((e) => e[0]);
  return ok.length ? Math.max(...ok) : Math.max(...entries.map((e) => e[0]));
}

export const fmt = (ind: Pick<CatalogIndicator, "precision" | "unitShort">) => (v: number | null) => formatValue(v, { precision: ind.precision, unitShort: ind.unitShort });

export function activeMembers(memberships: Membership[], institutionId: string, year: number): Set<string> {
  return new Set(memberships.filter((m) => m.institutionId === institutionId && m.since <= year && (m.until === null || m.until > year)).map((m) => m.entityId));
}

export function entityLabel(e: Entity | undefined, fallback: string): string {
  return e?.name ?? fallback;
}

export const DEFAULT_INDICATOR = "energy.renewables_share_elec";
