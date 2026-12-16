import {
  applyMinimumFlat,
  lineConfiguratorExtras,
  lineFullTotal,
  lineTotal,
  monthlySavings,
  monthlyTotal,
  oneTimeSavings,
  oneTimeTotal,
  resolvePricingModel,
  resolveQuantity,
  resolveUnitPrice,
  roundMoney,
  sonderpreisMonat,
  sumLineTotals,
  type LineCalcItem,
} from "@/lib/calc";
import { getSector, listBausteine, listBausteineForStep, listSteps } from "@/lib/api";
import {
  seppmailCloudOpenOptions,
} from "@/lib/data/seppmail-cloud";
import type {
  Baustein,
  Calculation,
  LineState,
  PricingModel,
  StepDefinition,
} from "@/lib/data/types";
import { ensureLine } from "@/lib/defaults";
import {
  appliedLicenseTier,
  azureConsumptionAnnualRevenue,
  azureConsumptionDiscountTier,
  portfolioDiscountPercent,
  withPortfolioDiscount,
} from "@/lib/data/lizenz-rabatt";

export interface ComputedLine {
  baustein: Baustein;
  line: LineState;
  unitPrice: number;
  total: number;
  fullTotal: number;
  savings: number;
  pricingModel: PricingModel;
  /** Effektiver Rabatt nach Sales Guide bzw. Zeilenrabatt. */
  appliedDiscount: number | null;
}

export function getLineState(
  calculation: Calculation,
  bausteinId: string,
): LineState {
  const base = ensureLine(calculation.lines, bausteinId);
  const baustein = listBausteine().find((b) => b.id === bausteinId);
  if (!baustein) return base;
  return {
    ...base,
    selectedOptionId:
      base.selectedOptionId ?? baustein.defaultOptionId ?? undefined,
    incidentManagement:
      baustein.incidentSwitch && base.incidentManagement == null
        ? true
        : base.incidentManagement,
  };
}

export function computeLine(
  calculation: Calculation,
  baustein: Baustein,
  relatedItems?: LineCalcItem[],
): ComputedLine {
  const line = getLineState(calculation, baustein.id);
  const pricingModel = resolvePricingModel(baustein, line);
  const related =
    relatedItems ??
    (baustein.relativeBausteinIds?.length
      ? baustein.relativeBausteinIds.map((id) => {
          const relatedBaustein =
            listBausteine().find((b) => b.id === id) ?? baustein;
          return {
            baustein: relatedBaustein,
            line: getLineState(calculation, id),
          };
        })
      : undefined);
  const unitPrice = resolveUnitPrice(baustein, calculation.licenseMode, {
    status: calculation.status,
    line,
    relatedItems: related,
    hourlyRate: calculation.hourlyRate,
  });
  const billed = applyMinimumFlat(
    baustein,
    unitPrice,
    resolveQuantity(baustein, line),
  );
  const catalog = listBausteine();
  const licenseTier = baustein.rabattfaehig
    ? appliedLicenseTier(calculation, catalog)
    : 0;
  const azureTier =
    baustein.product === "Azure Consumption"
      ? azureConsumptionDiscountTier(
          azureConsumptionAnnualRevenue(calculation, catalog),
        )
      : 0;
  const appliedDiscount = portfolioDiscountPercent(
    baustein,
    line,
    licenseTier,
    azureTier,
  );
  const input = {
    unitPrice: billed.unitPrice,
    quantity: billed.quantity,
    discountPercent: appliedDiscount,
    included: line.included,
    maxDiscountPercent: baustein.maxDiscountPercent,
    preisOffen: Boolean(baustein.preisOffen),
  };
  const extras = lineConfiguratorExtras(baustein, line);
  const sonder = sonderpreisMonat(baustein, line.quantity, line.included);
  const baseTotal = lineTotal(input);
  const baseFull = baustein.preisOffen ? 0 : lineFullTotal(input);
  const faktor = 1 - (appliedDiscount ?? 0) / 100;
  const total =
    sonder == null ? roundMoney(baseTotal + extras) : roundMoney(sonder * faktor + extras);
  const fullTotal =
    sonder == null ? roundMoney(baseFull + extras) : roundMoney(sonder + extras);
  return {
    baustein,
    line,
    unitPrice,
    total,
    fullTotal,
    savings: baustein.preisOffen ? 0 : roundMoney(fullTotal - total),
    pricingModel,
    appliedDiscount,
  };
}

/** Ausgewählte Zeilen mit offenem Preis (nicht in Summe). */
export function openPriceLines(calculation: Calculation): ComputedLine[] {
  return listBausteine()
    .map((baustein) => computeLine(calculation, baustein))
    .filter((line) => {
      if (!line.line.included) return false;
      if (line.baustein.preisOffen) return true;
      if (
        line.baustein.serviceConfigurator === "seppmail-cloud" &&
        seppmailCloudOpenOptions(line.line.seppmailCloud).length > 0
      ) {
        return true;
      }
      return false;
    });
}

function includedItems(calculation: Calculation) {
  return listBausteine()
    .map((baustein) => ({
      baustein,
      line: getLineState(calculation, baustein.id),
    }))
    .filter((item) => item.line.included);
}

export function totalForStep(
  calculation: Calculation,
  step: StepDefinition,
): number {
  if (step.format === "uebersicht") {
    return totalForCalculation(calculation);
  }
  const items = listBausteineForStep(step).map((baustein) => ({
    baustein,
    line: getLineState(calculation, baustein.id),
  }));
  return sumLineTotals(items, calculation.licenseMode, calculation.status);
}

/** Total pro Monat (nur monatliche Positionen). */
function pricedItems(calculation: Calculation) {
  return withPortfolioDiscount(
    calculation,
    includedItems(calculation),
    listBausteine(),
  );
}

export function totalForCalculation(calculation: Calculation): number {
  return monthlyTotal(
    pricedItems(calculation),
    calculation.licenseMode,
    calculation.status,
  );
}

export function oneTimeTotalForCalculation(calculation: Calculation): number {
  return oneTimeTotal(
    pricedItems(calculation),
    calculation.licenseMode,
    calculation.status,
  );
}

export function savingsForCalculation(calculation: Calculation): number {
  const items = pricedItems(calculation);
  return roundMoney(
    monthlySavings(items, calculation.licenseMode, calculation.status) +
      oneTimeSavings(items, calculation.licenseMode, calculation.status),
  );
}

export function hasOneTimeSelection(calculation: Calculation): boolean {
  return includedItems(calculation).some(
    (item) => item.baustein.billing === "einmalig",
  );
}

export interface SummarySection {
  step: StepDefinition;
  title: string;
  lines: ComputedLine[];
  subtotal: number;
}

export function sectionTitleForStep(
  step: StepDefinition,
  calculation: Calculation,
): string {
  if (step.hasProfitNpoSwitch) {
    const mode = calculation.licenseMode === "npo" ? "NPO" : "Profit";
    return `${step.product} (${mode})`;
  }
  if (step.sectorId === "alle") return step.label;
  const sector = getSector(step.sectorId);
  if (
    sector &&
    step.label.toLowerCase().includes(sector.name.toLowerCase())
  ) {
    return step.label;
  }
  if (sector && step.product !== sector.name) {
    return `${sector.name} · ${step.product}`;
  }
  return step.product || step.label;
}

/** selection = jede gesetzte Zeile. billed = nur Zeilen mit Betrag. */
export type SummaryScope = "selection" | "billed";

function isBilledLine(line: ComputedLine): boolean {
  return line.baustein.preisOffen || line.total !== 0;
}

function keepSummaryLine(
  line: ComputedLine,
  scope: SummaryScope | undefined,
  includeExtra: Set<string>,
  place: "step" | "extra",
): boolean {
  if (includeExtra.has(line.baustein.id)) return true;
  if (!line.line.included) return false;
  if (scope === "selection") return true;
  if (scope === "billed" || place === "extra") return isBilledLine(line);
  return true;
}

export function buildSummarySections(
  calculation: Calculation,
  options?: {
    includeBausteinIds?: string[];
    omitEmpty?: boolean;
    scope?: SummaryScope;
  },
): SummarySection[] {
  const includeExtra = new Set(options?.includeBausteinIds ?? []);
  const omitEmpty = options?.omitEmpty ?? false;
  const scope = options?.scope;

  const sections = listSteps()
    .filter((step) => step.format !== "uebersicht")
    .map((step) => {
      const lines = listBausteineForStep(step)
        .map((baustein) => computeLine(calculation, baustein))
        .filter((line) =>
          keepSummaryLine(line, scope, includeExtra, "step"),
        );

      return {
        step,
        title: sectionTitleForStep(step, calculation),
        lines,
        subtotal: subtotalOf(lines),
      };
    });

  const covered = new Set(
    sections.flatMap((section) =>
      section.lines.map((line) => line.baustein.id),
    ),
  );
  const extra = extraSections(calculation, covered, includeExtra, scope);

  return [...extra, ...sections].filter(
    (section) => !omitEmpty || section.lines.some((line) => line.line.included),
  );
}

function subtotalOf(lines: ComputedLine[]): number {
  return roundMoney(
    lines
      .filter((line) => line.line.included)
      .reduce((sum, line) => sum + line.total, 0),
  );
}

/** Zeilen, die in keinem Kalkulationsschritt stehen, z. B. Betrieb. */
function extraSections(
  calculation: Calculation,
  covered: Set<string>,
  includeExtra: Set<string>,
  scope?: SummaryScope,
): SummarySection[] {
  const lines = listBausteine()
    .filter((baustein) => !covered.has(baustein.id))
    .map((baustein) => computeLine(calculation, baustein))
    .filter((line) => keepSummaryLine(line, scope, includeExtra, "extra"));
  const groups = new Map<string, ComputedLine[]>();
  for (const line of lines) {
    const title = line.baustein.product || "Weitere";
    const group = groups.get(title) ?? [];
    group.push(line);
    groups.set(title, group);
  }
  return [...groups.entries()].map(([title, group], index) => ({
    step: {
      nummer: -(index + 1),
      label: title,
      sectorId: "waas",
      product: title,
      format: "auswahl",
    },
    title,
    lines: group,
    subtotal: subtotalOf(group),
  }));
}

/** Übersichtsschritt (Zusammenfassung). */
export function getOverviewStep(): StepDefinition | undefined {
  return listSteps().find((step) => step.format === "uebersicht");
}

export function maxStepNummer(): number {
  const steps = listSteps();
  return steps.reduce((max, step) => Math.max(max, step.nummer), 1);
}
