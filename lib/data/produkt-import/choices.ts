/** Choice-Texte, die Dataverse beim Excel-Import nur exakt so übernimmt. */

export const SEKTOREN = [
  "WaaS Management",
  "WaaS",
  "Lizenzen",
  "AOaaS Azure",
  "Cybersecurity",
] as const;

export const ARTEN = [
  "Lizenz",
  "Addon",
  "Service",
  "Baustein",
  "Azure-Position",
] as const;

export const EINHEITEN = [
  "pro User und Monat",
  "pauschal pro Monat",
  "pro Instanz und Monat",
  "einmalig",
] as const;

export const KUNDENTYPEN = ["Kommerziell", "NPO", "Beide"] as const;

export const ZAHLUNGSMODELLE = [
  "Yearly Prepaid",
  "Yearly Commitment",
  "Monthly Commitment",
] as const;

export const JA_NEIN = ["Ja", "Nein"] as const;

export type Sektor = (typeof SEKTOREN)[number];
export type Art = (typeof ARTEN)[number];
export type Einheit = (typeof EINHEITEN)[number];
export type Kundentyp = (typeof KUNDENTYPEN)[number];
export type Zahlungsmodell = (typeof ZAHLUNGSMODELLE)[number] | "";
export type JaNein = (typeof JA_NEIN)[number];

export const PRODUKT_COLUMNS = [
  "Name",
  "Sektor",
  "Art",
  "Einheit",
  "Verkaufspreis",
  "Managed-Service-Preis",
  "Kundentyp",
  "Zahlungsmodell",
  "Rabattfaehig",
  "Mindestmenge",
  "Mindestpreis",
  "Voraussetzung",
  "Aktiv",
  "Bemerkung",
] as const;

export const TEMPLATE_SHEETS = {
  Kalkulation: [
    "Name",
    "Kunde",
    "CRM-Id",
    "Ansprechpartner",
    "Typ",
    "Status",
    "Rabatt Lizenzen Prozent",
    "Total pro Monat",
    "Bemerkung",
  ],
  Kalkulationsposition: [
    "Name",
    "Kalkulation",
    "Produkt",
    "Menge",
    "Einzelpreis",
    "Rabatt Prozent",
    "Zeilentotal",
    "Herkunft",
  ],
  "Marketplace-Zuordnung": [
    "Name",
    "Produkt",
    "PriceableItemId",
    "ProductNumber",
    "MaterialNumber",
    "Preisfeld",
    "MarketplaceId",
    "Letzter Abgleich",
  ],
  "Preis-Historie": [
    "Name",
    "Produkt",
    "Preis",
    "Einkaufspreis",
    "Gueltig ab",
    "Quelle",
  ],
} as const;

export const CYBER_DEFENSE_VORAUSSETZUNG =
  "Business Premium inkl. Defender Suite, ab 50 Mitarbeitenden";
