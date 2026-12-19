"use client";
import { useRouter } from "next/navigation";
import { CountrySearch } from "@/components/ui/CountrySearch";
import { loadEntities } from "@/lib/data/client";
import { useAsync } from "@/lib/data/use-data";

/** Country switcher; the entity registry is fetched in the browser rather than embedded in each profile page. */
export function CountryJump() {
  const router = useRouter();
  const res = useAsync((signal) => loadEntities(signal), []);
  const entities = res.status === "ready" ? res.data.filter((e) => e.kind !== "aggregate") : [];
  return <CountrySearch entities={entities} onSelect={(e) => router.push(`/countries/${e.id}/`)} label="Go to another country" compact placeholder={res.status === "error" ? "Search unavailable" : "Go to another country…"} />;
}
