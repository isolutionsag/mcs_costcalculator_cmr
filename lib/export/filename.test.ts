import { describe, expect, it } from "vitest";
import { buildExportFilename, buildWordFilename } from "./filename";

describe("buildExportFilename", () => {
  it("transliteriert Umlaute und entfernt Leerzeichen", () => {
    const name = buildExportFilename(
      "Müller AG",
      "Büro Zürich",
      "xlsx",
      new Date("2026-03-18T12:00:00Z"),
    );
    expect(name).toBe(
      "Kalkulation_Mueller_AG_Buero_Zuerich_2026-03-18.xlsx",
    );
  });

  it("benennt Word mit MS-Prices, Kunde und Datum", () => {
    expect(
      buildWordFilename("Müller AG", new Date("2026-03-18T12:00:00Z")),
    ).toBe("MS-Prices-Mueller_AG-2026-03-18.docx");
  });
});
