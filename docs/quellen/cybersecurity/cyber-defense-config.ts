/**
 * Cyber Defense Services — Staffelpreise.
 * Quelle: Stand Meeting 01.12.2026, Preise etwa, von Bernhard bestätigen.
 */

import catalogJson from "../data/local/cyber-defense.json";

export type CyberDefenseTier = {
  minInclusive: number;
  maxInclusive: number;
  pricePerUserMonth: number;
};

export type CyberDefenseCatalog = {
  source: string;
  /** Einstiegshürde: Warnung unter diesem Wert. */
  minMitarbeiter: number;
  /** Ab diesem Wert: Preis auf Anfrage (TBD). */
  tbdAbMitarbeiter: number;
  tiers: CyberDefenseTier[];
};

export const CYBER_DEFENSE_CATALOG: CyberDefenseCatalog =
  catalogJson as CyberDefenseCatalog;

/** Einstiegshürde (Konstante laut Spec). */
export const MIN_MITARBEITER = CYBER_DEFENSE_CATALOG.minMitarbeiter;

export const TBD_AB_MITARBEITER = CYBER_DEFENSE_CATALOG.tbdAbMitarbeiter;

/**
 * Lizenznamen, die als ausreichende Basis gelten
 * (Business Premium oder E3/E5).
 */
export const CYBER_DEFENSE_LICENSE_NAME_PATTERNS: readonly RegExp[] = [
  /business\s*premium/i,
  /\be3\b/i,
  /\be5\b/i,
];

export function licenseSatisfiesCyberDefensePrerequisite(
  licenseName: string
): boolean {
  return CYBER_DEFENSE_LICENSE_NAME_PATTERNS.some((re) =>
    re.test(licenseName.trim())
  );
}
