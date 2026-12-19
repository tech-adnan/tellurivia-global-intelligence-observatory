export const SCENARIOS = [
  {
    id: "electricity-mix",
    title: "Electricity mix adjustment",
    summary: "Start from a country's reported generation mix, shift the shares, and see the weighted lifecycle carbon intensity of its electricity respond.",
    formula: "Σ shareᵢ × factorᵢ ÷ 100",
  },
  {
    id: "trade-exposure",
    title: "Trade exposure shock",
    summary: "Apply a disruption fraction to a stated bilateral trade value to see the directly exposed amount — arithmetic only, no GDP inference.",
    formula: "exposure = baseline × shock",
  },
  {
    id: "dependency-ratio",
    title: "Dependency ratio sensitivity",
    summary: "Adjust age-group populations and see how the age-dependency ratio changes. An age-based proxy, not an economic forecast.",
    formula: "(P₀₋₁₄ + P₆₅₊) ÷ P₁₅₋₆₄ × 100",
  },
] as const;

export type ScenarioId = (typeof SCENARIOS)[number]["id"];
