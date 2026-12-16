import {
  seppmailCloudOptionsTotal,
} from "@/lib/data/seppmail-cloud";
import { aheadInternetMonat, cyberDefensePreis, m365ManagementMonat } from "@/lib/preise";
import type {
  Baustein,
  BillingMode,
  Calculation,
  CalculationStatus,
  LicenseMode,
  LineState,
  PricingModel,
  WaasPackage,
} from "@/lib/data/types";

export type LineCalcItem = {
  baustein: Baustein;
  line: LineState;
};

/** Rundet auf 2 Dezimalstellen (Geldbeträge). */
export function roundMoney(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

/** Incident: Default inkl. (NEW-WAAS Spalte E), wenn Schalter fehlt. */
export function resolveIncidentManagement(
  baustein: Pick<Baustein, "incidentSwitch">,
  line?: Pick<LineState, "incidentManagement"> | null,
): boolean {
  if (!baustein.incidentSwitch) return true;
  return line?.incidentManagement !== false;
}

/** Gewählte Ausprägung oder Default. */
export function resolveSelectedOptionId(
  baustein: Pick<Baustein, "typ" | "auspraegungen" | "defaultOptionId">,
  line?: Pick<LineState, "selectedOptionId"> | null,
): string | null {
  if (baustein.typ !== "auswahl" || !baustein.auspraegungen?.length) {
    return null;
  }
  if (
    line?.selectedOptionId &&
    baustein.auspraegungen.some((o) => o.id === line.selectedOptionId)
  ) {
    return line.selectedOptionId;
  }
  return baustein.defaultOptionId ?? baustein.auspraegungen[0]?.id ?? null;
}

/** Leerer Rabatt gilt als 0, begrenzt auf 0–100 (oder maxDiscount). */
export function normalizeDiscount(
  discountPercent: number | null | undefined,
  maxDiscountPercent?: number | null,
): number {
  if (discountPercent == null || Number.isNaN(discountPercent)) return 0;
  const cappedMax =
    maxDiscountPercent != null && maxDiscountPercent > 0
      ? Math.min(100, maxDiscountPercent)
      : 100;
  return Math.min(cappedMax, Math.max(0, discountPercent));
}

/** true, wenn der Baustein einen Rabatt zulässt. */
/** true = Menge folgt der User-Anzahl (Einheit enthält «User», nicht pauschal). */
export function isPerUserBaustein(
  baustein: Pick<Baustein, "unitLabel" | "pricingModel">,
  pricingModel?: PricingModel,
): boolean {
  const model = pricingModel ?? baustein.pricingModel;
  if (model === "pauschal") return false;
  return /user/i.test(baustein.unitLabel ?? "");
}

export function allowsDiscount(
  baustein: Pick<Baustein, "maxDiscountPercent">,
): boolean {
  return (
    baustein.maxDiscountPercent != null && baustein.maxDiscountPercent > 0
  );
}

/** Effektives Preismodell: Zeile überschreibt Baustein, sonst Standard. */
export function resolvePricingModel(
  baustein: Pick<Baustein, "pricingModel" | "pricingModelSwitch">,
  line?: Pick<LineState, "pricingModel"> | null,
): PricingModel {
  if (baustein.pricingModelSwitch && line?.pricingModel) {
    return line.pricingModel;
  }
  return baustein.pricingModel ?? "pro-einheit";
}

export type ResolveUnitPriceBaustein = Pick<
  Baustein,
  "price" | "pricingModel"
> &
  Partial<
    Pick<
      Baustein,
      | "priceNpo"
      | "flatPrice"
      | "pricingModelSwitch"
      | "incidentSwitch"
      | "priceInklIncident"
      | "priceExklIncident"
      | "typ"
      | "auspraegungen"
      | "defaultOptionId"
      | "relativePercent"
      | "relativeBausteinIds"
      | "id"
      | "preisOffen"
      | "bookingPrices"
      | "defaultBookingType"
      | "unitLabel"
    >
  >;

export type ResolveUnitPriceLine = Partial<
  Pick<
    LineState,
    | "priceSnapshot"
    | "priceSnapshotNpo"
    | "flatPriceSnapshot"
    | "pricingModel"
    | "incidentManagement"
    | "selectedOptionId"
    | "included"
    | "quantity"
    | "discountPercent"
    | "bookingType"
  >
>;

export type LicenseBookingType = Exclude<
  NonNullable<LineState["bookingType"]>,
  null
>;

export function resolveBookingType(
  baustein: Pick<Baustein, "bookingPrices" | "defaultBookingType">,
  line?: Pick<LineState, "bookingType"> | null,
): LicenseBookingType | undefined {
  if (line?.bookingType) return line.bookingType;
  return baustein.defaultBookingType;
}

/** Preis aus Kommerziell/NPO × Buchungsart; null = Slot fehlt oder offen. */
export function resolveLicenseBookingPrice(
  baustein: Pick<Baustein, "bookingPrices">,
  licenseMode: LicenseMode,
  bookingType: LicenseBookingType | undefined,
): number | null {
  if (!baustein.bookingPrices || !bookingType) return null;
  const bucket =
    licenseMode === "npo"
      ? baustein.bookingPrices.npo
      : baustein.bookingPrices.kommerziell;
  if (!bucket || !(bookingType in bucket)) return null;
  const value = bucket[bookingType];
  return value == null ? null : value;
}

export function hasNpoBookingPrice(
  baustein: Pick<Baustein, "bookingPrices" | "priceNpo">,
): boolean {
  if (baustein.priceNpo != null) return true;
  const npo = baustein.bookingPrices?.npo;
  if (!npo) return false;
  return Object.values(npo).some((v) => v != null);
}

/**
 * Einzelpreis: bei eingereichten Kalkulationen Snapshot der Zeile,
 * sonst aktueller Baustein-Preis (Profit/NPO).
 * Bei Preismodell «pauschal» gilt der Pauschalpreis (Snapshot bzw. flatPrice).
 * Incident-Schalter, Ausprägungen und relative %-Preise (Security Advanced).
 * Preis offen / fehlender Preis → 0 (nicht in Summe).
 */
export function resolveUnitPrice(
  baustein: ResolveUnitPriceBaustein,
  licenseMode: LicenseMode = "profit",
  options?: {
    status?: CalculationStatus;
    line?: ResolveUnitPriceLine | null;
    relatedItems?: LineCalcItem[];
    hourlyRate?: number | null;
  },
): number {
  if (baustein.preisOffen) return 0;

  const model = resolvePricingModel(baustein, options?.line);
  const submitted =
    options?.status != null && options.status !== "entwurf";

  if (model === "pauschal") {
    if (submitted && options?.line?.flatPriceSnapshot != null) {
      return options.line.flatPriceSnapshot;
    }
    return baustein.flatPrice ?? 0;
  }

  if (submitted && options?.line) {
    if (
      licenseMode === "npo" &&
      options.line.priceSnapshotNpo != null
    ) {
      return options.line.priceSnapshotNpo;
    }
    if (options.line.priceSnapshot != null) {
      return options.line.priceSnapshot;
    }
  }

  if (baustein.typ === "auswahl" && baustein.auspraegungen?.length) {
    const optionId = resolveSelectedOptionId(baustein, options?.line);
    const option = baustein.auspraegungen.find((o) => o.id === optionId);
    if (option?.bookingPrices) {
      const bookingType = resolveBookingType(baustein, options?.line);
      const booked = resolveLicenseBookingPrice(
        { bookingPrices: option.bookingPrices },
        licenseMode,
        bookingType,
      );
      return booked ?? 0;
    }
    if (
      optionId === "advanced" &&
      baustein.relativePercent != null &&
      baustein.relativePercent > 0 &&
      baustein.relativeBausteinIds?.length &&
      options?.relatedItems
    ) {
      const baseSum = options.relatedItems
        .filter(
          (item) =>
            baustein.relativeBausteinIds!.includes(item.baustein.id) &&
            item.line.included,
        )
        .reduce((sum, item) => {
          const unit = resolveUnitPrice(item.baustein, licenseMode, {
            status: options.status,
            line: item.line,
            hourlyRate: options.hourlyRate,
            // keine Rekursion über relative Preise
            relatedItems: undefined,
          });
          return sum + unit;
        }, 0);
      return roundMoney((baseSum * baustein.relativePercent) / 100);
    }
    return option?.price ?? 0;
  }

  if (baustein.bookingPrices) {
    const bookingType = resolveBookingType(baustein, options?.line);
    const booked = resolveLicenseBookingPrice(
      baustein,
      licenseMode,
      bookingType,
    );
    return booked ?? 0;
  }

  if (licenseMode === "npo" && baustein.priceNpo != null) {
    return baustein.priceNpo;
  }

  if (baustein.incidentSwitch) {
    const inkl = resolveIncidentManagement(baustein, options?.line);
    if (inkl) {
      return baustein.priceInklIncident ?? baustein.price ?? 0;
    }
    return baustein.priceExklIncident ?? baustein.price ?? 0;
  }

  if (
    !submitted &&
    options?.hourlyRate != null &&
    baustein.unitLabel &&
    /stunde|hour/i.test(baustein.unitLabel)
  ) {
    return options.hourlyRate;
  }

  return baustein.price ?? 0;
}

/** Wendet ein WaaS-Paket auf Zeilen an (ein Klick). */
export function applyWaasPackageLines(
  lines: Record<string, LineState>,
  pkg: WaasPackage,
  quantity = 1,
): Record<string, LineState> {
  const next = { ...lines };
  for (const sel of pkg.selections) {
    const prev = next[sel.bausteinId] ?? {
      included: false,
      quantity,
      discountPercent: null,
    };
    next[sel.bausteinId] = {
      ...prev,
      included: sel.included,
      quantity: prev.quantity || quantity,
      selectedOptionId: sel.selectedOptionId ?? prev.selectedOptionId,
      incidentManagement:
        sel.incidentManagement ?? prev.incidentManagement ?? true,
    };
  }
  return next;
}

/**
 * Unter minimumQuantity gilt die Monatspauschale (flatPrice, Anzahl 1).
 * Ab der Schwelle gilt der Einzelpreis × Menge. Menge 0 bleibt 0.
 */
export function applyMinimumFlat(
  baustein: Pick<Baustein, "minimumQuantity" | "flatPrice">,
  unitPrice: number,
  quantity: number,
): { unitPrice: number; quantity: number } {
  const threshold = baustein.minimumQuantity;
  const flat = baustein.flatPrice;
  if (
    threshold == null ||
    flat == null ||
    quantity <= 0 ||
    quantity >= threshold
  ) {
    return { unitPrice, quantity };
  }
  return { unitPrice: flat, quantity: 1 };
}

/**
 * Anzahl für die Formel: bei Pauschal immer 1 (Anzahl entfällt).
 */
export function resolveQuantity(
  baustein: Pick<Baustein, "pricingModel" | "pricingModelSwitch">,
  line: Pick<LineState, "quantity" | "pricingModel">,
): number {
  if (resolvePricingModel(baustein, line) === "pauschal") return 1;
  return Math.max(0, line.quantity);
}

export interface LineTotalInput {
  unitPrice: number;
  quantity: number;
  discountPercent?: number | null;
  /** Bei Nein bzw. nicht ausgewählt = false → Total 0. */
  included: boolean;
  maxDiscountPercent?: number | null;
}

/**
 * Zeilentotal = Preis × Anzahl × (1 − Rabatt / 100).
 * Bei Pauschal: Anzahl = 1 (über resolveQuantity).
 * Einzige Preisformel für alle Schritte.
 */
export function lineTotal(input: LineTotalInput & { preisOffen?: boolean }): number {
  if (!input.included || input.preisOffen) return 0;
  const quantity = Math.max(0, input.quantity);
  const discount = normalizeDiscount(
    input.discountPercent,
    input.maxDiscountPercent,
  );
  return roundMoney(input.unitPrice * quantity * (1 - discount / 100));
}

/**
 * Zusätzliche Beträge aus eingebetteten Service-Konfiguratoren
 * (z. B. SEPPmail.cloud-Optionen). Managed-Service-Listenpreis bleibt separat.
 */
export function lineConfiguratorExtras(
  baustein: Pick<Baustein, "serviceConfigurator">,
  line: Pick<LineState, "included" | "seppmailCloud">,
): number {
  if (!line.included) return 0;
  if (baustein.serviceConfigurator === "seppmail-cloud") {
    return seppmailCloudOptionsTotal(line.seppmailCloud);
  }
  return 0;
}

export function sonderpreisMonat(
  baustein: Pick<Baustein, "id" | "name">,
  quantity: number,
  included: boolean,
): number | null {
  if (!included) return null;
  const id = baustein.id;
  const name = baustein.name;
  const menge = Math.max(0, quantity);
  if (id === "m365-management" || name.startsWith("Microsoft 365 Management")) {
    return m365ManagementMonat(menge);
  }
  if (id.startsWith("cyber-defense-") && id !== "cyber-defense-ab-800") {
    return cyberDefensePreis(menge).total ?? 0;
  }
  if (id.startsWith("ahead-internet")) return aheadInternetMonat(menge);
  return null;
}

function sonderMonat(item: LineCalcItem): number | null {
  return sonderpreisMonat(item.baustein, item.line.quantity, item.line.included);
}

/** Zeilentotal inkl. Konfigurator-Optionen. */
export function lineGrandTotal(
  item: LineCalcItem,
  licenseMode: LicenseMode = "profit",
  status?: CalculationStatus,
): number {
  const sonder = sonderMonat(item);
  if (sonder != null) {
    const discount = normalizeDiscount(
      item.line.discountPercent,
      item.baustein.maxDiscountPercent,
    );
    return roundMoney(
      sonder * (1 - discount / 100) + lineConfiguratorExtras(item.baustein, item.line),
    );
  }
  return roundMoney(
    lineTotal(toLineInput(item, licenseMode, status)) +
      lineConfiguratorExtras(item.baustein, item.line),
  );
}

/** Normalpreis ohne Rabatt (für Durchstreichung). */
export function lineFullTotal(
  input: Omit<LineTotalInput, "discountPercent">,
): number {
  return lineTotal({ ...input, discountPercent: 0 });
}

/** Ersparnis durch Rabatt. */
export function lineSavings(input: LineTotalInput): number {
  if (!input.included) return 0;
  return roundMoney(lineFullTotal(input) - lineTotal(input));
}

function toLineInput(
  item: LineCalcItem,
  licenseMode: LicenseMode,
  status?: CalculationStatus,
): LineTotalInput & { preisOffen?: boolean } {
  const billed = applyMinimumFlat(
    item.baustein,
    resolveUnitPrice(item.baustein, licenseMode, {
      status,
      line: item.line,
    }),
    resolveQuantity(item.baustein, item.line),
  );
  return {
    unitPrice: billed.unitPrice,
    quantity: billed.quantity,
    discountPercent: item.line.discountPercent,
    included: item.line.included,
    maxDiscountPercent: item.baustein.maxDiscountPercent,
    preisOffen: Boolean(item.baustein.preisOffen),
  };
}

export function sumLineTotals(
  items: LineCalcItem[],
  licenseMode: LicenseMode = "profit",
  status?: CalculationStatus,
): number {
  return roundMoney(
    items.reduce(
      (sum, item) => sum + lineGrandTotal(item, licenseMode, status),
      0,
    ),
  );
}

export function sumSavings(
  items: LineCalcItem[],
  licenseMode: LicenseMode = "profit",
  status?: CalculationStatus,
): number {
  return roundMoney(
    items.reduce(
      (sum, item) => sum + lineSavings(toLineInput(item, licenseMode, status)),
      0,
    ),
  );
}

function filterByBilling(
  items: LineCalcItem[],
  billing: BillingMode,
): LineCalcItem[] {
  return items.filter((item) => item.baustein.billing === billing);
}

/** Monatliche Positionen (Fusszeile «Total pro Monat»). */
export function monthlyTotal(
  items: LineCalcItem[],
  licenseMode: LicenseMode = "profit",
  status?: CalculationStatus,
): number {
  return sumLineTotals(
    filterByBilling(items, "monatlich"),
    licenseMode,
    status,
  );
}

/** Einmalpositionen («Total einmalig»). */
export function oneTimeTotal(
  items: LineCalcItem[],
  licenseMode: LicenseMode = "profit",
  status?: CalculationStatus,
): number {
  return sumLineTotals(filterByBilling(items, "einmalig"), licenseMode, status);
}

export function monthlySavings(
  items: LineCalcItem[],
  licenseMode: LicenseMode = "profit",
  status?: CalculationStatus,
): number {
  return sumSavings(filterByBilling(items, "monatlich"), licenseMode, status);
}

export function oneTimeSavings(
  items: LineCalcItem[],
  licenseMode: LicenseMode = "profit",
  status?: CalculationStatus,
): number {
  return sumSavings(filterByBilling(items, "einmalig"), licenseMode, status);
}

/** Hilfsfunktion: alle enthaltenen Zeilen einer Kalkulation. */
export function includedItems(
  calculation: Calculation,
  bausteine: Baustein[],
): LineCalcItem[] {
  return bausteine
    .map((baustein) => ({
      baustein,
      line: calculation.lines[baustein.id] ?? {
        included: false,
        quantity: 0,
        discountPercent: null,
      },
    }))
    .filter((item) => item.line.included);
}
