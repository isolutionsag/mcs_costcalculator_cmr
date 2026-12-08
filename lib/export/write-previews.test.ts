import { mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import { describe, it } from "vitest";
import { createDefaultLines } from "@/lib/defaults";
import type { Calculation } from "@/lib/data/types";
import { createExport } from "./run-export";

describe("export previews", () => {
  it("schreibt Dateien nach tmp/export-preview", async () => {
    const lines = createDefaultLines();
    lines["microsoft-365-e3-mit-teams"] = {
      included: true,
      quantity: 10,
      discountPercent: 10,
    };
    lines["m365-management"] = {
      included: true,
      quantity: 10,
      discountPercent: null,
    };
    lines["cyber-pos-ct-cy-11-soc-onboarding-fixpreis"] = {
      included: true,
      quantity: 1,
      discountPercent: null,
    };
    lines["cyber-defense-100-199"] = {
      included: true,
      quantity: 10,
      discountPercent: null,
    };

    const calc: Calculation = {
      id: "preview",
      name: "Export Preview",
      customer: "Beispiel AG",
      contactPerson: "Anna Beispiel",
      type: "Managed Services",
      status: "entwurf",
      createdBy: "Tester",
      createdAt: "2026-03-18T10:00:00.000Z",
      licenseMode: "npo",
      lines,
    };

    const outDir = path.resolve("tmp/export-preview");
    mkdirSync(outDir, { recursive: true });

    for (const format of ["docx", "xlsx", "pdf"] as const) {
      const result = await createExport(calc, format);
      writeFileSync(
        path.join(outDir, `preview.${format}`),
        Buffer.from(await result.blob.arrayBuffer()),
      );
    }
  }, 60000);
});
