import { formatChf } from "@/lib/format";
import type { Calculation } from "@/lib/data/types";
import {
  buildSummarySections,
  computeLine,
  oneTimeTotalForCalculation,
  savingsForCalculation,
  totalForCalculation,
} from "@/lib/totals";
import { listSteps, getSector } from "@/lib/api";
import { formatDateDe } from "@/lib/format-date";

export interface ExportLine {
  bausteinId: string;
  name: string;
  unitLabel: string;
  quantity: number;
  unitPrice: number;
  discountPercent: number | null;
  total: number;
  fullTotal: number;
  savings: number;
  billing: "monatlich" | "einmalig";
  sectorName: string;
  product: string;
  sectionTitle: string;
}

export interface ExportSection {
  stepNummer: number;
  title: string;
  lines: ExportLine[];
  subtotal: number;
}

export interface ExportModel {
  customer: string;
  projectName: string;
  contactPerson: string;
  organizationLabel: string;
  createdBy: string;
  createdAtLabel: string;
  status: Calculation["status"];
  sections: ExportSection[];
  /** Flache Positionen für Excel-Blatt «Positionen». */
  flatLines: ExportLine[];
  discountTotal: number;
  monthlyTotal: number;
  oneTimeTotal: number;
  hasOneTime: boolean;
  priceBasisLabel: string;
  priceNote: string;
  /** Formatierte Anzeigehilfen (UI/PDF/DOCX). */
  formatted: {
    monthlyTotal: string;
    oneTimeTotal: string;
    discountTotal: string;
  };
}

function todayIsoDate(): string {
  return new Date().toISOString().slice(0, 10);
}

/**
 * Neutrales Export-Objekt — einzige Quelle für docx/xlsx/pdf.
 * Zahlen nur aus lib/calc.ts / totals (die auf calc basieren).
 */
export function buildExportModel(calculation: Calculation): ExportModel {
  const sectionsRaw = buildSummarySections(calculation, { omitEmpty: true });
  const sections: ExportSection[] = sectionsRaw.map((section) => ({
    stepNummer: section.step.nummer,
    title: section.title,
    subtotal: section.subtotal,
    lines: section.lines
      .filter((line) => line.line.included)
      .map((line) => ({
        bausteinId: line.baustein.id,
        name: line.baustein.name,
        unitLabel: line.baustein.unitLabel,
        quantity: line.line.quantity,
        unitPrice: line.unitPrice,
        discountPercent: line.appliedDiscount,
        total: line.total,
        fullTotal: line.fullTotal,
        savings: line.savings,
        billing: line.baustein.billing,
        sectorName: getSector(line.baustein.sectorId)?.name ?? line.baustein.sectorId,
        product: line.baustein.product,
        sectionTitle: section.title,
      })),
  }));

  const discTotal = savingsForCalculation(calculation);
  const month = totalForCalculation(calculation);
  const once = oneTimeTotalForCalculation(calculation);

  const flatLines: ExportLine[] = [];
  for (const section of sections) {
    for (const line of section.lines) {
      flatLines.push(line);
    }
  }

  // Leere Schritte absichtlich nicht in sections; flat nur aus gewählten Zeilen.
  // Für Excel-Vollständigkeit: alle Schritte mit Auswahl würden schon in sections sein.

  const priceBasisLabel =
    calculation.status === "entwurf"
      ? `Preise Stand ${formatDateDe(todayIsoDate())}`
      : "Preise Stand Einreichung";

  return {
    customer: calculation.customer,
    projectName: calculation.name,
    contactPerson: calculation.contactPerson,
    organizationLabel:
      calculation.licenseMode === "npo" ? "NPO" : "Profit",
    createdBy: calculation.createdBy,
    createdAtLabel: formatDateDe(calculation.createdAt),
    status: calculation.status,
    sections,
    flatLines,
    discountTotal: discTotal,
    monthlyTotal: month,
    oneTimeTotal: once,
    hasOneTime: once > 0,
    priceBasisLabel,
    priceNote: "Alle Preise in CHF, exkl. MWST.",
    formatted: {
      monthlyTotal: formatChf(month),
      oneTimeTotal: formatChf(once),
      discountTotal: formatChf(discTotal),
    },
  };
}

/** Für Tests: Schrittanzahl ohne Übersicht. */
export function exportableStepCount(): number {
  return listSteps().filter((s) => s.format !== "uebersicht").length;
}

export { computeLine, formatChf };
