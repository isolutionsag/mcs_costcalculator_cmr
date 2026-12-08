/**
 * Cyber Defense Services — Staffeln für die Produkte-Seite.
 * Quelle: Meeting-Staffel (Preis pro User / Monat).
 */
import type { CatalogProduct } from "./produkte";

function tier(
  id: string,
  name: string,
  price: number | null,
): CatalogProduct {
  const offen = price == null;
  return {
    id,
    name,
    sektor: "cybersecurity",
    typ: "service",
    hinweis: "",
    preisOffen: offen,
    price: offen ? null : price,
    priceNpo: null,
    unitLabel: "pro User / Monat",
    bookingPrices: null,
    relatedSteps: [7],
    productGroup: "Services",
    sourceId: id,
  };
}

/** Reihenfolge = Sheet (Mitarbeitende-Staffel). */
export const CYBER_DEFENSE_PRODUCTS: CatalogProduct[] = [
  tier(
    "cyber-defense-1-20",
    "Cyber Defense Services (1–20 Mitarbeitende)",
    35,
  ),
  tier(
    "cyber-defense-21-50",
    "Cyber Defense Services (21–50 Mitarbeitende)",
    30.5,
  ),
  tier(
    "cyber-defense-51-99",
    "Cyber Defense Services (51–99 Mitarbeitende)",
    27.8,
  ),
  tier(
    "cyber-defense-100-199",
    "Cyber Defense Services (100–199 Mitarbeitende)",
    25.4,
  ),
  tier(
    "cyber-defense-200-299",
    "Cyber Defense Services (200–299 Mitarbeitende)",
    23.9,
  ),
  tier(
    "cyber-defense-300-399",
    "Cyber Defense Services (300–399 Mitarbeitende)",
    22.4,
  ),
  tier(
    "cyber-defense-400-499",
    "Cyber Defense Services (400–499 Mitarbeitende)",
    21.2,
  ),
  tier(
    "cyber-defense-500-799",
    "Cyber Defense Services (500–799 Mitarbeitende)",
    19.9,
  ),
  tier(
    "cyber-defense-ab-800",
    "Cyber Defense Services (ab 800 Mitarbeitende)",
    null,
  ),
];

export const CYBER_DEFENSE_ORDER: string[] = CYBER_DEFENSE_PRODUCTS.map(
  (p) => p.id,
);
