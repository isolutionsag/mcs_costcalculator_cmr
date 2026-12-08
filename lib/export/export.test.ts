import { describe, expect, it } from "vitest";
import ExcelJS from "exceljs";
import JSZip from "jszip";
import { createDefaultLines } from "@/lib/defaults";
import type { Calculation } from "@/lib/data/types";
import {
  oneTimeTotalForCalculation,
  savingsForCalculation,
  totalForCalculation,
} from "@/lib/totals";
import { buildExportModel } from "./model";
import { createExport } from "./run-export";

function sampleCalculation(): Calculation {
  const lines = createDefaultLines();
  lines["microsoft-365-e3-mit-teams"] = {
    included: true,
    quantity: 10,
    discountPercent: 10,
    bookingType: "jaehrlichVorauszahlung",
  };
  lines["m365-management"] = {
    included: true,
    quantity: 10,
    discountPercent: null,
  };
  // Leerer Bereich: Addons bewusst leer lassen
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

  return {
    id: "export-test",
    name: "Export Test",
    customer: "Beispiel AG",
    contactPerson: "Anna Beispiel",
    type: "Managed Services",
    status: "entwurf",
    createdBy: "Tester",
    createdAt: "2026-03-18T10:00:00.000Z",
    licenseMode: "npo",
    lines,
  };
}

describe("Export Formate", () => {
  it("baut Modell mit gleichen Totalen wie die Kalkulation", () => {
    const calc = sampleCalculation();
    const model = buildExportModel(calc);
    expect(model.monthlyTotal).toBe(totalForCalculation(calc));
    expect(model.oneTimeTotal).toBe(oneTimeTotalForCalculation(calc));
    expect(model.discountTotal).toBe(savingsForCalculation(calc));
    expect(model.hasOneTime).toBe(true);
    expect(model.organizationLabel).toBe("NPO");
    // Addons leer → kein Addon-Bereich
    expect(
      model.sections.every((s) => !s.title.toLowerCase().includes("addons")),
    ).toBe(true);
  });

  it("erzeugt docx/xlsx/pdf mit denselben Totalen", async () => {
    const calc = sampleCalculation();
    const model = buildExportModel(calc);

    const docx = await createExport(calc, "docx");
    const xlsx = await createExport(calc, "xlsx");
    const pdfFile = await createExport(calc, "pdf");

    expect(docx.blob.size).toBeGreaterThan(1000);
    expect(xlsx.blob.size).toBeGreaterThan(1000);
    expect(pdfFile.blob.size).toBeGreaterThan(1000);

    // DOCX: Text aus document.xml (Apostroph als &apos; escapen)
    const zip = await JSZip.loadAsync(await docx.blob.arrayBuffer());
    const xml = await zip.file("word/document.xml")?.async("string");
    expect(xml).toBeTruthy();
    const decoded = xml!
      .replace(/&apos;/g, "'")
      .replace(/&quot;/g, '"')
      .replace(/&amp;/g, "&")
      .replace(/&lt;/g, "<")
      .replace(/&gt;/g, ">");
    const visible = [...decoded.matchAll(/<w:t(?:\s[^>]*)?>([^<]*)<\/w:t>/g)]
      .map((match) => match[1] ?? "")
      .join("");
    expect(visible).toContain("Managed Services – Prices");
    expect(decoded).toContain('<w:pgSz w:w="16838" w:h="11906" w:orient="landscape"/>');
    expect(decoded).not.toContain("{{");

    // XLSX: Totale aus Zusammenfassung
    const workbook = new ExcelJS.Workbook();
    await workbook.xlsx.load(await xlsx.blob.arrayBuffer());
    const sheet = workbook.getWorksheet("Zusammenfassung");
    expect(sheet).toBeTruthy();
    let foundMonthly = false;
    let foundOnce = false;
    let foundDiscount = false;
    sheet!.eachRow((row) => {
      const label = String(row.getCell(1).value ?? "");
      const value = row.getCell(6).value;
      const numeric =
        typeof value === "number"
          ? value
          : typeof value === "object" &&
              value &&
              "result" in value &&
              typeof (value as { result?: number }).result === "number"
            ? (value as { result: number }).result
            : null;
      if (label === "Total pro Monat" && numeric != null) {
        expect(numeric).toBe(model.monthlyTotal);
        foundMonthly = true;
      }
      if (label === "Total einmalig" && numeric != null) {
        expect(numeric).toBe(model.oneTimeTotal);
        foundOnce = true;
      }
      if (label === "Rabatt total" && numeric != null) {
        expect(numeric).toBe(model.discountTotal);
        foundDiscount = true;
      }
    });
    expect(foundMonthly && foundOnce && foundDiscount).toBe(true);

    // PDF: Text extrahieren
    const pdfjs = await import("pdfjs-dist/legacy/build/pdf.mjs");
    const loadingTask = pdfjs.getDocument({
      data: new Uint8Array(await pdfFile.blob.arrayBuffer()),
      useSystemFonts: true,
    });
    const pdfDoc = await loadingTask.promise;
    let text = "";
    for (let pageNum = 1; pageNum <= pdfDoc.numPages; pageNum += 1) {
      const page = await pdfDoc.getPage(pageNum);
      const content = await page.getTextContent();
      text += content.items
        .map((item) => ("str" in item ? item.str : ""))
        .join(" ");
    }
    expect(text).toContain(model.formatted.monthlyTotal);
    expect(text).toContain(model.formatted.oneTimeTotal);
    expect(text).toContain(model.formatted.discountTotal);
  }, 60000);
});
