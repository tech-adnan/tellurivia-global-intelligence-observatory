"use client";
import { ChoroplethMap } from "@/components/maps/ChoroplethMap";

export function LocatorMap({ entityId, name, anchor }: { entityId: string; name: string; anchor: [number, number] | null }) {
  return (
    <ChoroplethMap
      fill={(id) => (id === entityId ? "#4f9dff" : "#1a2433")}
      selected={entityId}
      rotate={anchor ? [anchor[0], Math.max(-50, Math.min(50, anchor[1]))] : null}
      label={(id, n) => (id === entityId ? name : n)}
      ariaLabel={`Locator map highlighting ${name}`}
    />
  );
}
