import { Suspense } from "react";
import { buildMetadata } from "@/lib/metadata";
import { PageHeader, Container } from "@/components/layout/PageHeader";
import { TimelineWorkspace } from "@/features/timeline/TimelineWorkspace";
import { LoadingBlock } from "@/components/ui/States";

export const metadata = buildMetadata({ title: "Historical timeline", description: "Play through actual annual observations since 2000 with comparable colour scales and explicit gaps.", path: "/timeline/" });

export default function TimelinePage() {
  return (
    <>
      <PageHeader eyebrow="Historical data explorer" title="Timeline" lead="Playback steps only through years that contain real observations. Gaps stay visible; nothing is interpolated." crumbs={[{ href: "/", label: "Home" }, { label: "Timeline" }]} />
      <Container className="py-10">
        <Suspense fallback={<LoadingBlock className="h-96" />}>
          <TimelineWorkspace />
        </Suspense>
      </Container>
    </>
  );
}
