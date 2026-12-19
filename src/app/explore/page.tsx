import { Suspense } from "react";
import { buildMetadata } from "@/lib/metadata";
import { ExplorerWorkspace } from "@/features/explorer/ExplorerWorkspace";
import { LoadingBlock } from "@/components/ui/States";

export const metadata = buildMetadata({ title: "Global explorer", description: "Explore verified indicators across six intelligence domains on an interactive 3D globe or accessible 2D map.", path: "/explore/" });

export default function ExplorePage() {
  return (
    <>
      <h1 className="sr-only">Global intelligence explorer</h1>
      <Suspense fallback={<LoadingBlock label="Loading explorer" className="h-[80vh]" />}>
        <ExplorerWorkspace />
      </Suspense>
      <noscript>
        <p className="p-6 text-sm text-ink-2">The interactive explorer needs JavaScript. Country profiles, system pages and the data catalog are readable without it.</p>
      </noscript>
    </>
  );
}
