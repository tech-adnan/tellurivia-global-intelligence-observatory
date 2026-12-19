import type { IndicatorMeta, ObservationStatus } from "./data/schemas";

/** Observation status for a value of an indicator in a given year (Directive §15). */
export function statusFor(meta: Pick<IndicatorMeta, "statusRules">, year: number, value: number | null): { status: ObservationStatus; note: string | null } {
  if (value === null) return { status: "missing", note: null };
  const rule = [...meta.statusRules].sort((a, b) => b.fromYear - a.fromYear).find((r) => year >= r.fromYear);
  return rule ? { status: rule.status, note: rule.note } : { status: "observed", note: null };
}
