import type { Baustein, WaasPackage } from "./types";

/**
 * WaaS Management aus docs/quellen/waas-management/NEW-WAAS-COST-CALC.xlsx
 * (Tabelle1 Kalkulator R36–78, Benchmark R3–15, Hilfstabelle, BKB Example).
 *
 * Preise gerundet auf 2 Dezimalstellen (Dataverse Decimal 18,2).
 * Herkunft: eingabe = Literal in der Quelle, formel = berechnete Zelle.
 */

const CORE_RELATIVE_IDS = [
  "m365-management",
  "intune-management",
  "endpoint-management",
  "telefonie",
  "user-help-desk",
] as const;

/** Betrieb / Entscheidung (Schritt 1). */
export const waasManagementBausteine: Baustein[] = [
  {
    id: "m365-management",
    sectorId: "waas",
    product: "Betrieb",
    name: "Microsoft 365 Management",
    description: "",
    // inkl = F7 (Oberer Preis M365 exkl. E3); exkl = G38 bei allen Kernzeilen Ja
    price: 16.68,
    priceInklIncident: 16.68,
    priceExklIncident: 9.77,
    herkunft: "formel",
    herkunftInklIncident: "formel",
    herkunftExklIncident: "formel",
    incidentSwitch: true,
    typ: "ja_nein",
    unitLabel: "pro User",
    billing: "monatlich",
    pricingModel: "pro-einheit",
    flatPrice: null,
    maxDiscountPercent: null,
    benchmarkId: "bm-m365-exkl-e3",
  },
  {
    id: "intune-management",
    sectorId: "waas",
    product: "Betrieb",
    name: "Intune Management",
    description: "",
    // inkl = D8 (Benchmark-Mittelwert, Eingabe); exkl = G39
    price: 11,
    priceInklIncident: 11,
    priceExklIncident: 6.44,
    herkunft: "eingabe",
    herkunftInklIncident: "eingabe",
    herkunftExklIncident: "formel",
    incidentSwitch: true,
    typ: "ja_nein",
    unitLabel: "pro User",
    billing: "monatlich",
    pricingModel: "pro-einheit",
    flatPrice: null,
    maxDiscountPercent: null,
    benchmarkId: "bm-intune",
  },
  {
    id: "endpoint-management",
    sectorId: "waas",
    product: "Betrieb",
    name: "Endpoint Management",
    description: "",
    // inkl = D10; exkl = G40
    price: 27.59,
    priceInklIncident: 27.59,
    priceExklIncident: 16.15,
    herkunft: "formel",
    herkunftInklIncident: "formel",
    herkunftExklIncident: "formel",
    incidentSwitch: true,
    typ: "ja_nein",
    unitLabel: "pro User",
    billing: "monatlich",
    pricingModel: "pro-einheit",
    flatPrice: null,
    maxDiscountPercent: null,
    benchmarkId: "bm-fat-exkl-uhd",
  },
  {
    id: "telefonie",
    sectorId: "waas",
    product: "Betrieb",
    name: "Telefonie",
    description: "",
    // inkl = D14; exkl = G41
    price: 6.8,
    priceInklIncident: 6.8,
    priceExklIncident: 3.98,
    herkunft: "formel",
    herkunftInklIncident: "formel",
    herkunftExklIncident: "formel",
    incidentSwitch: true,
    typ: "ja_nein",
    unitLabel: "pro User",
    billing: "monatlich",
    pricingModel: "pro-einheit",
    flatPrice: null,
    maxDiscountPercent: null,
    benchmarkId: "bm-telefonie-exkl-lizenz",
  },
  {
    id: "user-help-desk",
    sectorId: "waas",
    product: "Betrieb",
    name: "User Help Desk",
    description: "",
    // Hilfstabelle: User Help Desk | SPOC Support; Preis UHD = E33
    price: 16.41,
    herkunft: "formel",
    typ: "auswahl",
    defaultOptionId: "spoc-support",
    defaultIncluded: true,
    auspraegungen: [
      {
        id: "user-help-desk-option",
        name: "User Help Desk",
        price: 16.41,
        herkunft: "formel",
      },
      {
        id: "spoc-support",
        name: "SPOC Support",
        price: 0,
        herkunft: "formel",
      },
    ],
    unitLabel: "pro User",
    billing: "monatlich",
    pricingModel: "pro-einheit",
    flatPrice: null,
    maxDiscountPercent: null,
  },
  {
    id: "advanced-business-hours",
    sectorId: "waas",
    product: "Betrieb",
    name: "Advanced Business Hours",
    description: "",
    // F43 = IF(Ja, 900, 0) — Pauschal-Eingabe; Pro-User = 900/Userzahl (formel, kein fester Listenpreis)
    price: null,
    herkunft: "eingabe",
    typ: "ja_nein",
    unitLabel: "pauschal / Monat",
    billing: "monatlich",
    pricingModel: "pauschal",
    flatPrice: 900,
    pricingModelSwitch: false,
    maxDiscountPercent: null,
  },
  {
    id: "security-level",
    sectorId: "waas",
    product: "Betrieb",
    name: "Security Level",
    description: "",
    // Basic → 0; Advanced → SUM(E38:E42)*0.2 (kein fester Listenpreis)
    price: 0,
    herkunft: "formel",
    typ: "auswahl",
    defaultOptionId: "basic",
    defaultIncluded: true,
    auspraegungen: [
      { id: "basic", name: "Basic", price: 0, herkunft: "formel" },
      { id: "advanced", name: "Advanced", price: null, herkunft: "formel" },
    ],
    relativePercent: 20,
    relativeBausteinIds: [...CORE_RELATIVE_IDS],
    unitLabel: "pro User",
    billing: "monatlich",
    pricingModel: "pro-einheit",
    flatPrice: null,
    maxDiscountPercent: null,
  },
  {
    id: "isae3402",
    sectorId: "waas",
    product: "Betrieb",
    name: "ISAE3402",
    description: "",
    // F46 = IF(ja, 600, 0) — Pauschal-Eingabe
    price: null,
    herkunft: "eingabe",
    typ: "ja_nein",
    unitLabel: "pauschal / Monat",
    billing: "monatlich",
    pricingModel: "pauschal",
    flatPrice: 600,
    maxDiscountPercent: null,
  },
];

/**
 * Stundenpools / Optionen NEW-WAAS R52–56 als Services mit Stundensatz (Eingaben E52–E56).
 * R59 «User inkl. Change» ist ein abgeleiteter Totalwert, keine Service-Zeile.
 */
export const waasManagementServicesBausteine: Baustein[] = [
  {
    id: "waas-mgmt-svc-nach-aufwand",
    sectorId: "waas",
    product: "Services",
    name: "nach Aufwand",
    description: "",
    price: 215,
    herkunft: "eingabe",
    typ: "menge",
    unitLabel: "pro Stunde",
    billing: "monatlich",
    pricingModel: "pro-einheit",
    flatPrice: null,
    maxDiscountPercent: null,
  },
  {
    id: "waas-mgmt-svc-stundenpool-bis-100",
    sectorId: "waas",
    product: "Services",
    name: "Stundenpool bis 100",
    description: "",
    price: 190,
    herkunft: "eingabe",
    typ: "menge",
    unitLabel: "pro Stunde",
    billing: "monatlich",
    pricingModel: "pro-einheit",
    flatPrice: null,
    maxDiscountPercent: null,
  },
  {
    id: "waas-mgmt-svc-stundenpool-bis-1000",
    sectorId: "waas",
    product: "Services",
    name: "Stundenpool bis 1000",
    description: "",
    // Quelle R54 Schreibweise «Stundedpool»
    price: 180,
    herkunft: "eingabe",
    typ: "menge",
    unitLabel: "pro Stunde",
    billing: "monatlich",
    pricingModel: "pro-einheit",
    flatPrice: null,
    maxDiscountPercent: null,
  },
  {
    id: "waas-mgmt-svc-inkl-inc",
    sectorId: "waas",
    product: "Services",
    name: "Inkl. INC",
    description: "",
    price: 190,
    herkunft: "eingabe",
    typ: "menge",
    unitLabel: "pro Stunde",
    billing: "monatlich",
    pricingModel: "pro-einheit",
    flatPrice: null,
    maxDiscountPercent: null,
  },
];

/**
 * Ausprägungen R72–75. Zusammensetzung aus Namen + Kalkulator-Struktur abgeleitet
 * (Benchmark «Workplace as a Service» = M365+Intune+Endpoint; FSI = Security/ISAE).
 * Keine Formel verknüpft die Paketnamen mit den Ja/Nein-Zellen — siehe offene-punkte.
 */
export const waasPackages: WaasPackage[] = [
  {
    id: "pkg-waas",
    name: "WaaS",
    selections: [
      { bausteinId: "m365-management", included: true, incidentManagement: true },
      { bausteinId: "intune-management", included: true, incidentManagement: true },
      { bausteinId: "endpoint-management", included: true, incidentManagement: true },
      { bausteinId: "telefonie", included: false },
      {
        bausteinId: "user-help-desk",
        included: true,
        selectedOptionId: "spoc-support",
      },
      { bausteinId: "advanced-business-hours", included: false },
      {
        bausteinId: "security-level",
        included: true,
        selectedOptionId: "basic",
      },
      { bausteinId: "isae3402", included: false },
    ],
  },
  {
    id: "pkg-waas-uhd",
    name: "WaaS + UHD",
    selections: [
      { bausteinId: "m365-management", included: true, incidentManagement: true },
      { bausteinId: "intune-management", included: true, incidentManagement: true },
      { bausteinId: "endpoint-management", included: true, incidentManagement: true },
      { bausteinId: "telefonie", included: false },
      {
        bausteinId: "user-help-desk",
        included: true,
        selectedOptionId: "user-help-desk-option",
      },
      { bausteinId: "advanced-business-hours", included: false },
      {
        bausteinId: "security-level",
        included: true,
        selectedOptionId: "basic",
      },
      { bausteinId: "isae3402", included: false },
    ],
  },
  {
    id: "pkg-waas-fsi",
    name: "WaaS 4 FSI",
    selections: [
      { bausteinId: "m365-management", included: true, incidentManagement: true },
      { bausteinId: "intune-management", included: true, incidentManagement: true },
      { bausteinId: "endpoint-management", included: true, incidentManagement: true },
      { bausteinId: "telefonie", included: false },
      {
        bausteinId: "user-help-desk",
        included: true,
        selectedOptionId: "spoc-support",
      },
      { bausteinId: "advanced-business-hours", included: false },
      {
        bausteinId: "security-level",
        included: true,
        selectedOptionId: "advanced",
      },
      { bausteinId: "isae3402", included: true },
    ],
  },
  {
    id: "pkg-waas-fsi-uhd",
    name: "WaaS 4 FSI + UHD",
    selections: [
      { bausteinId: "m365-management", included: true, incidentManagement: true },
      { bausteinId: "intune-management", included: true, incidentManagement: true },
      { bausteinId: "endpoint-management", included: true, incidentManagement: true },
      { bausteinId: "telefonie", included: false },
      {
        bausteinId: "user-help-desk",
        included: true,
        selectedOptionId: "user-help-desk-option",
      },
      { bausteinId: "advanced-business-hours", included: false },
      {
        bausteinId: "security-level",
        included: true,
        selectedOptionId: "advanced",
      },
      { bausteinId: "isae3402", included: true },
    ],
  },
];

export function getWaasPackage(id: string): WaasPackage | undefined {
  return waasPackages.find((pkg) => pkg.id === id);
}
