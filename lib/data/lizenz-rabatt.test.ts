import { describe, expect, it } from "vitest";
import { roundMoney } from "@/lib/calc";
import { catalogBausteine } from "@/lib/data/produkte";
import { computeLine } from "@/lib/totals";
import type { Baustein, Calculation, LineState } from "@/lib/data/types";
import {
  DISCOUNTABLE_LICENSE_IDS,
  azureConsumptionDiscountTier,
  isDiscountableLicense,
  appliedLicenseTier,
  licenseAnnualRevenue,
  licenseDiscountTier,
} from "./lizenz-rabatt";

const NOT_DISCOUNTABLE = [
  "microsoft-copilot-for-microsoft-365",
  "microsoft-365-copilot-business",
  "microsoft-365-audio-conferencing",
  "teams-phone-standard-license",
  "microsoft-defender-fuer-server-plan-1",
  "microsoft-defender-fuer-server-plan-2",
  "ahead-internet-lizenz-pro-monat",
];

function line(quantity: number): LineState {
  return { included: true, quantity, discountPercent: null };
}

function calculation(
  lines: Record<string, LineState>,
  mode: Calculation["licenseMode"] = "profit",
  extra: Partial<Calculation> = {},
): Calculation {
  return {
    id: "calc",
    name: "Test",
    customer: "Kunde",
    contactPerson: "Person",
    type: "Managed Services",
    status: "entwurf",
    createdBy: "Test",
    createdAt: "2026-01-01T00:00:00.000Z",
    licenseMode: mode,
    lines,
    ...extra,
  };
}

describe("licenseDiscountTier", () => {
  it("49'999 -> 0 %", () => {
    expect(licenseDiscountTier(49_999, "profit")).toBe(0);
  });

  it("50'001 -> 5 %", () => {
    expect(licenseDiscountTier(50_001, "profit")).toBe(5);
  });

  it("200'001 -> 10 %", () => {
    expect(licenseDiscountTier(200_001, "profit")).toBe(10);
  });

  it("400'001 -> 15 %", () => {
    expect(licenseDiscountTier(400_001, "profit")).toBe(15);
  });

  it("NPO 50'001 -> 5 %", () => {
    expect(licenseDiscountTier(50_001, "npo")).toBe(5);
    expect(licenseDiscountTier(49_999, "npo")).toBe(0);
    expect(licenseDiscountTier(400_001, "npo")).toBe(5);
  });

  it("hält die Stufengrenzen", () => {
    expect(licenseDiscountTier(50_000, "profit")).toBe(0);
    expect(licenseDiscountTier(200_000, "profit")).toBe(5);
    expect(licenseDiscountTier(400_000, "profit")).toBe(10);
  });
});

describe("azureConsumptionDiscountTier", () => {
  it("unter 50'001 bleibt 0 %, ab 50'001 sind es 5 %", () => {
    expect(azureConsumptionDiscountTier(49_999)).toBe(0);
    expect(azureConsumptionDiscountTier(50_001)).toBe(5);
  });
});

describe("rabattfaehig", () => {
  it("markiert nur die Sales-Guide-Lizenzen", () => {
    for (const id of DISCOUNTABLE_LICENSE_IDS) {
      expect(isDiscountableLicense(id)).toBe(true);
      expect(
        catalogBausteine.find((item) => item.id === id)?.rabattfaehig,
      ).toBe(true);
    }
    for (const id of NOT_DISCOUNTABLE) {
      expect(isDiscountableLicense(id)).toBe(false);
      expect(
        catalogBausteine.find((item) => item.id === id)?.rabattfaehig,
      ).toBe(false);
    }
  });

  it("Copilot und Teams Phone zählen nicht zum Jahresumsatz", () => {
    const calc = calculation({
      "microsoft-365-f3-mit-teams": line(1),
      "microsoft-copilot-for-microsoft-365": line(500),
      "teams-phone-standard-license": line(500),
    });
    expect(licenseAnnualRevenue(calc, catalogBausteine)).toBe(
      roundMoney(8.1 * 12),
    );
    expect(
      licenseDiscountTier(
        licenseAnnualRevenue(calc, catalogBausteine),
        "profit",
      ),
    ).toBe(0);
  });
});

describe("Portfoliorabatt in der Zeile", () => {
  it("setzt die Stufe automatisch, Copilot bleibt voll", () => {
    const quantity = 515;
    const calc = calculation({
      "microsoft-365-f3-mit-teams": line(quantity),
      "microsoft-copilot-for-microsoft-365": line(quantity),
    });
    const f3 = catalogBausteine.find(
      (item) => item.id === "microsoft-365-f3-mit-teams",
    ) as Baustein;
    const copilot = catalogBausteine.find(
      (item) => item.id === "microsoft-copilot-for-microsoft-365",
    ) as Baustein;
    expect(appliedLicenseTier(calc, catalogBausteine)).toBe(5);
    expect(computeLine(calc, f3).total).toBe(
      roundMoney(8.1 * quantity * 0.95),
    );
    expect(computeLine(calc, copilot).total).toBe(roundMoney(25.92 * quantity));
  });
});
