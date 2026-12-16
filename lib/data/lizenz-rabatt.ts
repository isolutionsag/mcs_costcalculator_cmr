import {
  resolveQuantity,
  resolveUnitPrice,
  roundMoney,
} from "@/lib/calc";
import { azureConsumptionRabattProzent, lizenzrabattProzent } from "@/lib/preise";
import {
  catalogDiscountCeiling,
  discountBand,
  submitAllowed,
} from "@/lib/profile/profil";
import type {
  Baustein,
  Calculation,
  LicenseMode,
  LineState,
} from "@/lib/data/types";

/**
 * Rabattfähige Microsoft-Lizenzen laut Sales Guide.
 * Alles andere (Copilot, Audio Conferencing, Teams Phone, Defender für Server
 * über Azure, Dritt- und EDU-Lizenzen) ist nicht rabattfähig.
 */
export const DISCOUNTABLE_LICENSE_IDS = new Set<string>([
  "microsoft-365-f3-mit-teams",
  "microsoft-365-business-premium-mit-teams",
  "microsoft-365-e3-mit-teams",
  "microsoft-365-e5-mit-teams",
  "exchange-online-plan-1",
  "exchange-online-plan-2",
  "microsoft-defender-for-endpoint-p2",
  "microsoft-defender-for-office-365-plan-1",
  "microsoft-defender-for-office-365-plan-2",
  "microsoft-defender-suite-addon",
  "microsoft-defender-suite-for-microsoft-365-business-premium-addon",
  "microsoft-defender-for-business-servers",
  "additional-sharepoint-teams-storage-gb",
]);

export function isDiscountableLicense(productId: string): boolean {
  return DISCOUNTABLE_LICENSE_IDS.has(productId);
}

/** @deprecated Die Freigabe hängt an der Profilrolle, nicht am Namen. */
export function isLicenseDiscountApprover(fullName: string): boolean {
  return fullName.trim().toLowerCase().startsWith("bernhard");
}

export function isAzureConsumption(
  baustein: Pick<Baustein, "product">,
): boolean {
  return baustein.product === "Azure Consumption";
}

/**
 * Kommerziell: unter 50'001 = 0 %, bis 200'000 = 5 %, bis 400'000 = 10 %,
 * ab 400'001 = 15 %. NPO: unter 50'001 = 0 %, ab 50'001 = 5 %.
 */
export function licenseDiscountTier(
  annualRevenue: number,
  mode: LicenseMode,
): number {
  return lizenzrabattProzent(annualRevenue, mode === "npo" ? "npo" : "kommerziell");
}

/** Azure Consumption: ab 50'001 im Jahr 5 %, sonst 0 %. */
export function azureConsumptionDiscountTier(annualRevenue: number): number {
  return azureConsumptionRabattProzent(annualRevenue);
}

function annualSum(
  calculation: Pick<Calculation, "licenseMode" | "lines" | "status">,
  catalog: Baustein[],
  include: (baustein: Baustein) => boolean,
): number {
  let sum = 0;
  for (const baustein of catalog) {
    if (!include(baustein)) continue;
    const line = calculation.lines[baustein.id];
    if (!line?.included) continue;
    const unit = resolveUnitPrice(baustein, calculation.licenseMode, {
      status: calculation.status,
      line,
    });
    const quantity = resolveQuantity(baustein, line);
    sum += unit * quantity * 12;
  }
  return roundMoney(sum);
}

/** Jahresumsatz nur aus rabattfähigen, ausgewählten Lizenzen. */
export function licenseAnnualRevenue(
  calculation: Pick<Calculation, "licenseMode" | "lines" | "status">,
  catalog: Baustein[],
): number {
  return annualSum(calculation, catalog, (baustein) =>
    Boolean(baustein.rabattfaehig),
  );
}

export function azureConsumptionAnnualRevenue(
  calculation: Pick<Calculation, "licenseMode" | "lines" | "status">,
  catalog: Baustein[],
): number {
  return annualSum(calculation, catalog, isAzureConsumption);
}

export function enteredLicenseDiscount(
  calculation: Pick<Calculation, "licenseDiscountPercent">,
): number {
  const value = calculation.licenseDiscountPercent ?? 0;
  if (Number.isNaN(value) || value < 0) return 0;
  return Math.min(100, value);
}

/** true = rot, oder über der grünen Stufe und noch nicht freigegeben. */
export function licenseDiscountBlocked(
  calculation: Calculation,
  catalog: Baustein[],
): boolean {
  const entered = enteredLicenseDiscount(calculation);
  const tier = licenseDiscountTier(
    licenseAnnualRevenue(calculation, catalog),
    calculation.licenseMode,
  );
  const band = discountBand(
    entered,
    tier,
    catalogDiscountCeiling(calculation.licenseMode),
  );
  return !submitAllowed(band, Boolean(calculation.licenseDiscountApproved));
}

/** Stufe, die auf alle rabattfähigen Lizenzen gilt. Keine freie Eingabe. */
export function appliedLicenseTier(
  calculation: Pick<Calculation, "licenseMode" | "lines" | "status">,
  catalog: Baustein[],
): number {
  return licenseDiscountTier(
    licenseAnnualRevenue(calculation, catalog),
    calculation.licenseMode,
  );
}

/**
 * Portfoliorabatt für rabattfähige Lizenzen, Azure-Stufe für Consumption,
 * sonst der Zeilenrabatt.
 */
export function portfolioDiscountPercent(
  baustein: Pick<Baustein, "rabattfaehig" | "product">,
  line: Pick<LineState, "discountPercent">,
  licenseTierPercent: number,
  azureTierPercent: number,
): number | null {
  if (baustein.rabattfaehig) return licenseTierPercent;
  if (isAzureConsumption(baustein)) return azureTierPercent;
  return line.discountPercent;
}

export function withPortfolioDiscount<
  T extends { baustein: Baustein; line: LineState },
>(calculation: Calculation, items: T[], catalog: Baustein[]): T[] {
  const licenseTier = appliedLicenseTier(calculation, catalog);
  const azureTier = azureConsumptionDiscountTier(
    azureConsumptionAnnualRevenue(calculation, catalog),
  );
  return items.map((item) => {
    const discountPercent = portfolioDiscountPercent(
      item.baustein,
      item.line,
      licenseTier,
      azureTier,
    );
    if (discountPercent === item.line.discountPercent) return item;
    return {
      ...item,
      line: { ...item.line, discountPercent },
    };
  });
}
