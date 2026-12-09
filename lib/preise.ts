/**
 * Bernhards Preismodell. Reine Funktion, die Oberfläche ruft nur das Ergebnis ab.
 */

export function roundGeld(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

/**
 * Microsoft 365 Management, marginale Stufen.
 * Fix 500, dann 10.00 bis User 100, 7.155 bis User 300, danach 0.6825.
 * Unter 20 Usern gilt die Mindestabnahme, also 700.00.
 */
export function m365ManagementMonat(users: number): number {
  const menge = Math.max(0, Math.floor(users));
  if (menge === 0) return 0;
  const billed = Math.max(menge, 20);
  const erste = Math.min(billed, 100) * 10;
  const zweite = Math.min(Math.max(billed - 100, 0), 200) * 7.155;
  const dritte = Math.max(billed - 300, 0) * 0.6825;
  return roundGeld(500 + erste + zweite + dritte);
}

const CYBER_DEFENSE_STUFEN: Array<{ bis: number; preis: number }> = [
  { bis: 20, preis: 35 },
  { bis: 50, preis: 30.5 },
  { bis: 99, preis: 27.8 },
  { bis: 199, preis: 25.4 },
  { bis: 299, preis: 23.9 },
  { bis: 399, preis: 22.4 },
  { bis: 499, preis: 21.2 },
  { bis: 799, preis: 19.9 },
];

export const CYBER_DEFENSE_VORAUSSETZUNG =
  "Business Premium inkl. Defender Suite, ab 50 Mitarbeitenden";

export interface CyberDefensePreis {
  /** null ab 800 Mitarbeitenden, der Preis ist noch offen. */
  preisProUser: number | null;
  total: number | null;
  /** Unter 50 Mitarbeitenden warnen, nicht blockieren. */
  warnung: boolean;
  offen: boolean;
}

/** Eine Stufe gilt für die ganze Firma, nicht nur für die User in der Spanne. */
export function cyberDefensePreis(mitarbeitende: number): CyberDefensePreis {
  const menge = Math.max(0, Math.floor(mitarbeitende));
  if (menge === 0) {
    return { preisProUser: null, total: 0, warnung: true, offen: false };
  }
  if (menge >= 800) {
    return { preisProUser: null, total: null, warnung: false, offen: true };
  }
  const stufe = CYBER_DEFENSE_STUFEN.find((item) => menge <= item.bis);
  const preisProUser = stufe?.preis ?? null;
  return {
    preisProUser,
    total: preisProUser == null ? null : roundGeld(menge * preisProUser),
    warnung: menge < 50,
    offen: false,
  };
}

/** ahead Internet Lizenz: nie unter 400.00 im Monat. */
export function aheadInternetMonat(menge: number): number {
  const anzahl = Math.max(0, menge);
  if (anzahl === 0) return 0;
  return roundGeld(Math.max(anzahl * 8, 400));
}

export type LizenzModus = "kommerziell" | "npo";

/**
 * Rabatt auf den Jahresumsatz der rabattfähigen Lizenzen.
 * Kommerziell: 0 unter 50'001, 5 ab 50'001, 10 ab 200'001, 15 ab 400'001.
 * NPO: 0 unter 50'001, 5 ab 50'001.
 */
export function lizenzrabattProzent(jahresumsatz: number, modus: LizenzModus): number {
  if (jahresumsatz < 50_001) return 0;
  if (modus === "npo") return 5;
  if (jahresumsatz < 200_001) return 5;
  if (jahresumsatz < 400_001) return 10;
  return 15;
}

/** Azure Consumption: 5 Prozent ab 50'001 Jahresumsatz. */
export function azureConsumptionRabattProzent(jahresumsatz: number): number {
  return jahresumsatz >= 50_001 ? 5 : 0;
}

export interface LizenzPosition {
  jahresbetrag: number;
  rabattfaehig: boolean;
}

/**
 * Der Rabatt gilt auf das ganze rabattfähige Portfolio.
 * Nicht rabattfähige Positionen zählen weder für die Schwelle noch werden sie rabattiert.
 */
export function lizenzPortfolio(
  modus: LizenzModus,
  positionen: readonly LizenzPosition[],
): { schwelle: number; prozent: number; rabatt: number; netto: number } {
  let schwelle = 0;
  let ausserhalb = 0;
  for (const position of positionen) {
    if (position.rabattfaehig) schwelle += position.jahresbetrag;
    else ausserhalb += position.jahresbetrag;
  }
  schwelle = roundGeld(schwelle);
  ausserhalb = roundGeld(ausserhalb);
  const prozent = lizenzrabattProzent(schwelle, modus);
  const rabatt = roundGeld(schwelle * (prozent / 100));
  return { schwelle, prozent, rabatt, netto: roundGeld(schwelle - rabatt + ausserhalb) };
}
