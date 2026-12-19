import { Suspense } from "react";
import { buildMetadata } from "@/lib/metadata";
import { PageHeader, Container } from "@/components/layout/PageHeader";
import { ScenarioLab } from "@/features/scenarios/ScenarioLab";
import { LoadingBlock } from "@/components/ui/States";

export const metadata = buildMetadata({ title: "Scenario laboratory", description: "Transparent, deterministic educational models: electricity mix, trade exposure and dependency ratio.", path: "/scenarios/" });

export default function ScenariosPage() {
  return (
    <>
      <PageHeader
        eyebrow="Scenario laboratory"
        title="What-if, with the formula showing"
        lead="Three deterministic educational models. Every result shows its baseline, assumptions, formula, sensitivity and limitations. None of them is a forecast or a risk score."
        crumbs={[{ href: "/", label: "Home" }, { label: "Scenarios" }]}
      />
      <Container className="py-10">
        <Suspense fallback={<LoadingBlock className="h-96" />}>
          <ScenarioLab />
        </Suspense>
      </Container>
    </>
  );
}
