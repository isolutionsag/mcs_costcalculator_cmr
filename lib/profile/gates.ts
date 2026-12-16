import { ApiError } from "@/lib/api/contract";
import {
  enteredLicenseDiscount,
  licenseAnnualRevenue,
  licenseDiscountBlocked,
  licenseDiscountTier,
} from "@/lib/data/lizenz-rabatt";
import type { Baustein, Calculation } from "@/lib/data/types";
import {
  canApprove,
  catalogDiscountCeiling,
  discountBand,
  lineDiscountIsRed,
  type Rolle,
} from "./profil";

export function assertDiscountApproval(
  rolle: Rolle,
  calculation: Calculation,
  catalog: Baustein[],
): void {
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
  if (!canApprove(rolle, band)) {
    throw new ApiError(
      band === "rot"
        ? "Rot bleibt gesperrt."
        : "Nur Lead oder Admin kann diesen Rabatt freigeben.",
      "forbidden",
    );
  }
}

export function assertCanSubmit(calculation: Calculation, catalog: Baustein[]): void {
  if (
    lineDiscountIsRed(calculation.lines, catalog) ||
    licenseDiscountBlocked(calculation, catalog)
  ) {
    throw new ApiError(
      "Rabatt liegt im roten Bereich oder wartet auf Freigabe.",
      "forbidden",
    );
  }
}
