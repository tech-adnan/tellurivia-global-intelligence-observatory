import { describe, expect, it } from "vitest";
import { csvWithMetadata, escapeCsvCell, safeFilename, toCsv } from "@/lib/csv";

describe("CSV export safety", () => {
  it("neutralises spreadsheet formula injection", () => {
    expect(escapeCsvCell("=HYPERLINK(\"http://x\")")).toBe(`"'=HYPERLINK(""http://x"")"`);
    expect(escapeCsvCell("+cmd")).toBe("'+cmd");
    expect(escapeCsvCell("@SUM(A1)")).toBe("'@SUM(A1)");
    expect(escapeCsvCell("\tfoo")).toBe("'\tfoo");
  });
  it("keeps negative numbers numeric", () => {
    expect(escapeCsvCell(-3.5)).toBe("-3.5");
    expect(escapeCsvCell("-3.5")).toBe("-3.5");
  });
  it("leaves missing values empty, never zero", () => {
    expect(escapeCsvCell(null)).toBe("");
    expect(escapeCsvCell(undefined)).toBe("");
    expect(escapeCsvCell(NaN)).toBe("");
  });
  it("quotes commas, quotes and newlines", () => {
    expect(toCsv([["a,b", 'say "hi"', "x\ny"]])).toBe(`"a,b","say ""hi""","x\ny"\r\n`);
  });
  it("prepends metadata rows", () => {
    const out = csvWithMetadata({ source: "OWID" }, ["entity", "year"], [["ind", 2020]]);
    expect(out.split("\r\n")[0]).toBe("# source,OWID");
    expect(out).toContain("entity,year\r\nind,2020");
  });
  it("produces safe filenames", () => {
    expect(safeFilename("../../etc/passwd TELLURIVIA")).toBe("etc-passwd-tellurivia");
  });
});
