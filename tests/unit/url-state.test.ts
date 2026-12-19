import { describe, expect, it } from "vitest";
import { parseCompareState, parseExplorerState, serializeCompareState, serializeExplorerState } from "@/lib/url-state";

const ctx = {
  indicatorIds: new Set(["a.x", "b.y"]),
  entityIds: new Set(["ind", "chn", "usa", "deu", "bra"]),
  overlayIds: new Set(["eu"]),
  yearRange: [2000, 2025] as [number, number],
  defaultIndicator: "a.x",
};

describe("explorer URL state", () => {
  it("round-trips", () => {
    const s = { indicator: "b.y", year: 2010, entity: "ind", mode: "map" as const, overlay: "eu" };
    const q = serializeExplorerState(s, "a.x");
    expect(parseExplorerState(new URLSearchParams(q), ctx).state).toEqual(s);
  });
  it("falls back on invalid input and reports issues", () => {
    const { state, issues } = parseExplorerState(new URLSearchParams("i=evil&y=1800&c=<script>&o=nato"), ctx);
    expect(state).toEqual({ indicator: "a.x", year: null, entity: null, mode: "globe", overlay: null });
    expect(issues).toHaveLength(4);
  });
  it("omits defaults", () => {
    expect(serializeExplorerState({ indicator: "a.x", year: null, entity: null, mode: "globe", overlay: null }, "a.x")).toBe("");
  });
});

describe("compare URL state", () => {
  it("validates ISO codes, dedupes and caps at four", () => {
    const { state, issues } = parseCompareState(new URLSearchParams("c=ind,IND,xxx,chn,usa,deu,bra&i=b.y"), { ...ctx, defaultEntities: ["ind"] });
    expect(state.entities).toEqual(["ind", "chn", "usa", "deu"]);
    expect(issues.some((i) => i.includes("xxx"))).toBe(true);
    expect(issues.some((i) => i.includes("four"))).toBe(true);
  });
  it("serialises", () => {
    expect(serializeCompareState({ entities: ["ind", "chn"], indicator: "a.x", mode: "common", year: 2015 })).toBe("?c=ind%2Cchn&i=a.x&mode=common&y=2015");
  });
});
