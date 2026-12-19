import { Suspense } from "react";
import { buildMetadata } from "@/lib/metadata";
import { PageHeader, Container } from "@/components/layout/PageHeader";
import { CompareWorkspace } from "@/features/compare/CompareWorkspace";
import { LoadingBlock } from "@/components/ui/States";

export const metadata = buildMetadata({ title: "Compare countries", description: "Compare two to four countries on any verified indicator, with explicit observation years and CSV export.", path: "/compare/" });

export default function ComparePage() {
  return (
    <>
      <PageHeader eyebrow="Comparison workspace" title="Compare countries" lead="Two to four countries, one indicator at a time, on a single consistent unit. No composite scores." crumbs={[{ href: "/", label: "Home" }, { label: "Compare" }]} />
      <Container className="py-10">
        <Suspense fallback={<LoadingBlock className="h-96" />}>
          <CompareWorkspace />
        </Suspense>
      </Container>
    </>
  );
}
