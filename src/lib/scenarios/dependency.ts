/**
 * Scenario 3 — Demographic dependency sensitivity (Directive §26).
 * Total dependency ratio = (P₀₋₁₄ + P₆₅₊) / P₁₅₋₆₄ × 100. Age-based proxy only; it does not
 * measure labour-force participation, productivity or fiscal outcomes.
 */
export interface AgeGroups {
  young: number; // 0–14
  working: number; // 15–64
  old: number; // 65+
}

export interface DependencyResult {
  total: number | null;
  youth: number | null;
  oldAge: number | null;
}

export function dependencyRatios(g: AgeGroups): DependencyResult {
  for (const [k, v] of Object.entries(g)) if (!Number.isFinite(v) || v < 0) throw new Error(`${k} population must be a non-negative number.`);
  if (g.working === 0) return { total: null, youth: null, oldAge: null }; // undefined ratio, never Infinity
  return {
    total: ((g.young + g.old) / g.working) * 100,
    youth: (g.young / g.working) * 100,
    oldAge: (g.old / g.working) * 100,
  };
}

/** Apply percentage changes to each age group (e.g. { old: +20 } = 20% more people aged 65+). */
export function adjustGroups(g: AgeGroups, changesPct: Partial<Record<keyof AgeGroups, number>>): AgeGroups {
  const f = (k: keyof AgeGroups) => Math.max(0, g[k] * (1 + (changesPct[k] ?? 0) / 100));
  return { young: f("young"), working: f("working"), old: f("old") };
}

/** Dependency ratio across a sweep of old-age changes, holding other groups constant. */
export function oldAgeSweep(g: AgeGroups, steps = [-20, -10, 0, 10, 20, 30, 40, 50]) {
  return steps.map((pct) => ({ pct, total: dependencyRatios(adjustGroups(g, { old: pct })).total }));
}
