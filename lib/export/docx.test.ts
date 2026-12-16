import { describe, expect, it } from "vitest";
import JSZip from "jszip";
import { createDefaultLines } from "@/lib/defaults";
import type { Calculation } from "@/lib/data/types";
import { buildDocxBlob } from "./docx";
import { formatAmount, unitPeriod } from "./word-quote";

const PAGE_SIZE = '<w:pgSz w:w="16838" w:h="11906" w:orient="landscape"/>';
const PAGE_MARGIN =
  '<w:pgMar w:top="1361" w:right="2098" w:bottom="1196" w:left="1361" w:header="680" w:footer="397" w:gutter="0"/>';

function sampleCalculation(): Calculation {
  const lines = createDefaultLines();
  for (const line of Object.values(lines)) line.included = false;
  lines["m365-management"] = {
    included: true,
    quantity: 20,
    discountPercent: null,
  };
  lines["waas-mgmt-svc-nach-aufwand"] = {
    included: true,
    quantity: 100,
    discountPercent: null,
  };
  lines["backup-fuer-virtuelle-maschinen-pro-instanz"] = {
    included: true,
    quantity: 2,
    discountPercent: null,
  };
  lines["cyber-defense-100-199"] = {
    included: true,
    quantity: 20,
    discountPercent: null,
  };
  lines["microsoft-365-e3-mit-teams"] = {
    included: true,
    quantity: 20,
    discountPercent: null,
    bookingType: "jaehrlichVorauszahlung",
  };

  return {
    id: "word-template",
    name: "Workplace",
    customer: "Beispiel AG",
    contactPerson: "Anna Beispiel",
    type: "Managed Services",
    status: "entwurf",
    createdBy: "MCS Agent",
    createdAt: "2026-03-18T10:00:00.000Z",
    licenseMode: "profit",
    userCount: 20,
    lines,
  };
}

function decodeXml(value: string): string {
  return value
    .replace(/&apos;/g, "'")
    .replace(/&#39;/g, "'")
    .replace(/&quot;/g, '"')
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">");
}

function cellTexts(row: string): string[] {
  return [...row.matchAll(/<w:tc[\s>][\s\S]*?<\/w:tc>/g)].map((cell) =>
    decodeXml(
      [...cell[0].matchAll(/<w:t(?:\s[^>]*)?>([^<]*)<\/w:t>/g)]
        .map((match) => match[1] ?? "")
        .join(""),
    ),
  );
}

function parseAmount(value: string): number {
  return Number(value.replace(/'/g, ""));
}

describe("Word-Vorlage", () => {
  it("formatiert Beträge und Einheiten wie die Vorlage", () => {
    expect(formatAmount(27744)).toBe("27'744.00");
    expect(formatAmount(8)).toBe("8.00");
    expect(unitPeriod("pro User / Monat", "monatlich")).toBe("/user /month");
    expect(unitPeriod("pro Stunde", "monatlich")).toBe("Hour");
    expect(unitPeriod("pauschal / Monat", "monatlich")).toBe("/month");
    expect(unitPeriod("pro Standort / Monat", "monatlich")).toBe("/Location / month");
  });

  it("lässt Seitenmass, Logo und Jahressummen unverändert", async () => {
    const blob = await buildDocxBlob(sampleCalculation());
    const zip = await JSZip.loadAsync(await blob.arrayBuffer());
    const xml = await zip.file("word/document.xml")?.async("string");
    expect(xml).toBeTruthy();
    const document = xml ?? "";
    expect(document).toContain(PAGE_SIZE);
    expect(document).toContain(PAGE_MARGIN);
    expect(document).not.toContain("{{");
    expect(document).toContain("Erstellt von: MCS Agent");
    expect(document).not.toContain("Elbit");

    const header = await zip.file("word/header1.xml")?.async("string");
    expect(header).toBeTruthy();
    expect(header ?? "").toMatch(/<w:drawing\b/);
    expect(header ?? "").toMatch(/r:embed=/);
    const media = Object.keys(zip.files).filter((name) =>
      name.startsWith("word/media/"),
    );
    expect(media.length).toBeGreaterThan(0);
    expect(await zip.file("word/footer1.xml")?.async("string")).toBeTruthy();

    const tables = [...document.matchAll(/<w:tbl\b[\s\S]*?<\/w:tbl>/g)].map(
      (match) => match[0],
    );
    expect(tables.length).toBe(5);
    for (const table of tables) {
      const widths = [...table.matchAll(/<w:gridCol\b[^>]*w:w="(\d+)"/g)].map(
        (match) => Number(match[1]),
      );
      expect(widths.reduce((sum, width) => sum + width, 0)).toBe(13369);
    }
    expect(
      [...tables[0].matchAll(/<w:gridCol\b[^>]*w:w="(\d+)"/g)].map((match) =>
        Number(match[1]),
      ),
    ).toEqual([11335, 2034]);
    expect(
      [...tables[1].matchAll(/<w:gridCol\b[^>]*w:w="(\d+)"/g)].map((match) =>
        Number(match[1]),
      ),
    ).toEqual([5665, 1276, 2552, 1842, 2034]);

    const overview = [...tables[0].matchAll(/<w:tr[\s>][\s\S]*?<\/w:tr>/g)].map(
      (match) => cellTexts(match[0]),
    );
    const blockRows = overview.slice(1, -1);
    const overviewTotal = overview[overview.length - 1]?.[1] ?? "";
    expect(blockRows.map((row) => row[0])).toEqual([
      "Managed Services",
      "Professional Services",
      "AOaaS Azure",
      "Cybersecurity",
    ]);

    let summed = 0;
    tables.slice(1).forEach((table, index) => {
      const rows = [...table.matchAll(/<w:tr[\s>][\s\S]*?<\/w:tr>/g)].map((match) =>
        cellTexts(match[0]),
      );
      const total = rows[rows.length - 1]?.at(-1) ?? "";
      expect(total).toBe(blockRows[index]?.[1]);
      summed += parseAmount(total);
    });
    expect(formatAmount(summed)).toBe(overviewTotal);
  });

  it("entspricht der Beispielkalkulation", async () => {
    const blob = await buildDocxBlob(sampleCalculation());
    const zip = await JSZip.loadAsync(await blob.arrayBuffer());
    const xml = (await zip.file("word/document.xml")?.async("string")) ?? "";
    const text = decodeXml(
      [...xml.matchAll(/<w:t(?:\s[^>]*)?>([^<]*)<\/w:t>/g)]
        .map((match) => match[1] ?? "")
        .join("\n"),
    );
    expect(text).toMatchSnapshot();
  });
});
