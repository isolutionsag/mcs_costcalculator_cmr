/** Sektoren sind erweiterbar (z. B. Cybersecurity, Weitere Produkte). */
export type SectorId = "waas" | "aoaas" | "cybersecurity" | "weitere";

export type StepFormat = "entscheidung" | "auswahl" | "uebersicht";

export type CalculationStatus =
  | "entwurf"
  | "in-pruefung"
  | "fertig"
  | "fehler";

export type CalculationType = "Managed Services" | "Projekt" | "Rahmenvertrag";

export type LicenseMode = "profit" | "npo";

export type BillingMode = "monatlich" | "einmalig";

/** Preismodell: pro Einheit (User/Gerät) oder monatliche Pauschale. */
export type PricingModel = "pro-einheit" | "pauschal";

/** Entscheidungszeile: Ja/Nein, Ausprägungswahl oder Mengenposition. */
export type BausteinTyp = "ja_nein" | "auswahl" | "menge";

/** Herkunft des Listenpreises laut Quelle (Eingabezelle vs. Formel). */
export type PreisHerkunft = "eingabe" | "formel";

export interface BausteinAuspraegung {
  id: string;
  name: string;
  /** null = in der Quelle kein fester Listenpreis. */
  price: number | null;
  herkunft?: PreisHerkunft;
  /**
   * Buchungspreise dieser Variante. Wenn gesetzt, gilt sie statt der
   * Produkt-Preismatrix.
   */
  bookingPrices?: {
    kommerziell: Partial<
      Record<
        | "jaehrlichVorauszahlung"
        | "jaehrlichVerpflichtung"
        | "monatlichVerpflichtung"
        | "azureMonatlich",
        number | null
      >
    > | null;
    npo: Partial<
      Record<
        | "jaehrlichVorauszahlung"
        | "jaehrlichVerpflichtung"
        | "monatlichVerpflichtung"
        | "azureMonatlich",
        number | null
      >
    > | null;
  } | null;
}

export interface Sector {
  id: SectorId;
  name: string;
}

export interface BenchmarkRow {
  id: string;
  name: string;
  mean: number | null;
  lower: number | null;
  upper: number | null;
  /** z. B. «2026» aus NEW-WAAS C3. */
  asOf: string;
}

export interface Baustein {
  id: string;
  sectorId: SectorId;
  /** Produktgruppe innerhalb des Sektors, z. B. Betrieb, Lizenzen. */
  product: string;
  name: string;
  description: string;
  /**
   * Monats- bzw. Einmalpreis (Profit / Standard) pro Einheit.
   * null = Preis in Quelle nicht bestätigt / offen.
   * Bei Incident-Schalter: entspricht priceInklIncident.
   */
  price: number | null;
  /** Optionaler Non-Profit-Preis (Lizenzen). */
  priceNpo?: number | null;
  unitLabel: string;
  /** monatlich = laufend; einmalig = einmalige Position. */
  billing: BillingMode;
  /**
   * Standard-Preismodell. Bei Schalter (z. B. ABH) in der Zeile überschreibbar.
   */
  pricingModel: PricingModel;
  /**
   * Pauschalpreis (monatlich), wenn Preismodell «pauschal» gewählt ist.
   * null/undefined = kein Pauschalmodell.
   */
  flatPrice?: number | null;
  /**
   * Unter dieser Menge gilt flatPrice als Monatspauschale,
   * ab dieser Menge price × Menge (z. B. ahead: unter 50 User 400.–).
   */
  minimumQuantity?: number | null;
  /**
   * true = UI bietet Schalter pro Einheit / Pauschal (Advanced Business Hours).
   */
  pricingModelSwitch?: boolean;
  /**
   * Höchst-Rabattsatz in Prozent.
   * leer / null / 0 = kein Rabatt möglich.
   */
  maxDiscountPercent: number | null;
  /**
   * Sales Guide: zählt zum Lizenzumsatz und darf den Portfoliorabatt erhalten.
   * false = z. B. Copilot, Teams Phone, Audio Conferencing, Azure-Serverpläne, Dritt- und EDU-Lizenzen.
   */
  rabattfaehig?: boolean;
  /**
   * Addon-Bereich für Tabs (z. B. security, luware, avepoint).
   * Freier String — Tabs entstehen aus den Gruppen der Daten.
   */
  addonArea?: string;
  /**
   * Hersteller-Produktnummer / Marketplace-ID für späteren API-Abgleich.
   * leer wenn in der Quelle nicht vorhanden.
   */
  sourceId?: string | null;
  defaultIncluded?: boolean;
  defaultQuantity?: number;
  /** Entscheidungstyp; Default ja_nein für bestehende Zeilen. */
  typ?: BausteinTyp;
  /** Ausprägungen bei typ «auswahl». */
  auspraegungen?: BausteinAuspraegung[];
  /** Standard-Ausprägung. */
  defaultOptionId?: string;
  /**
   * Herkunft des aktuellen Listenpreises (inkl. Incident bzw. Hauptpreis).
   */
  herkunft?: PreisHerkunft;
  /** Preis inkl. Incident Management (NEW-WAAS Spalte E). */
  priceInklIncident?: number | null;
  /** Preis exkl. Incident Management (NEW-WAAS Spalte G). */
  priceExklIncident?: number | null;
  herkunftInklIncident?: PreisHerkunft;
  herkunftExklIncident?: PreisHerkunft;
  /** true = Zeile hat Incident-Umschalter. */
  incidentSwitch?: boolean;
  /** Verknüpfung zur Benchmark-Zeile (reine Anzeige). */
  benchmarkId?: string | null;
  /**
   * Security Level Advanced: Anteil an Summe anderer Bausteine
   * (NEW-WAAS E45 = SUM(E38:E42)*0.2).
   */
  relativePercent?: number | null;
  relativeBausteinIds?: string[];
  /** true = Preis in Quelle offen; nicht in Summe, Hinweis «Preis offen». */
  preisOffen?: boolean;
  /**
   * Microsoft-Lizenz-Preismatrix (Kommerziell/NPO × Buchungsart).
   * null = einfacher Listenpreis.
   */
  bookingPrices?: {
    kommerziell: Partial<
      Record<
        | "jaehrlichVorauszahlung"
        | "jaehrlichVerpflichtung"
        | "monatlichVerpflichtung"
        | "azureMonatlich",
        number | null
      >
    > | null;
    npo: Partial<
      Record<
        | "jaehrlichVorauszahlung"
        | "jaehrlichVerpflichtung"
        | "monatlichVerpflichtung"
        | "azureMonatlich",
        number | null
      >
    > | null;
  } | null;
  defaultBookingType?:
    | "jaehrlichVorauszahlung"
    | "jaehrlichVerpflichtung"
    | "monatlichVerpflichtung"
    | "azureMonatlich";
  /**
   * Eingebetteter Konfigurator (z. B. SEPPmail.cloud-Optionen am Managed Service).
   */
  serviceConfigurator?: "seppmail-cloud";
}

export interface WaasPackage {
  id: string;
  name: string;
  /** Vorgegebene Zusammenstellung (ein Klick im Ablauf). */
  selections: Array<{
    bausteinId: string;
    included: boolean;
    selectedOptionId?: string;
    incidentManagement?: boolean;
  }>;
}

export interface StepDefinition {
  nummer: number;
  /** Stepper-Label */
  label: string;
  sectorId: SectorId | "alle";
  product: string;
  format: StepFormat;
  /** Filter auf Bausteine dieses Produkts; leer bei Zusammenfassung. */
  productFilter?: string;
  /** Addon-Tabs, falls format Auswahl mit Bereichen. */
  tabs?: Array<{ id: string; label: string }>;
  /** Label für «Weiter zu …». */
  nextLabel?: string;
  /** Profit/NPO-Schalter (Lizenzen). */
  hasProfitNpoSwitch?: boolean;
}

export interface LineState {
  included: boolean;
  quantity: number;
  /** leer / null = 0 */
  discountPercent: number | null;
  /**
   * Überschreibt Baustein-Preismodell, wenn pricingModelSwitch aktiv ist.
   */
  pricingModel?: PricingModel;
  /** Beim Einreichen vom Baustein kopiert. */
  priceSnapshot?: number | null;
  priceSnapshotNpo?: number | null;
  /** Beim Einreichen vom Baustein kopiert (Pauschal). */
  flatPriceSnapshot?: number | null;
  /** Gewählte Ausprägung (typ auswahl). */
  selectedOptionId?: string | null;
  /**
   * Incident Management für Zeilen mit incidentSwitch.
   * true = inkl. Incident (Default), false = exkl. Incident.
   */
  incidentManagement?: boolean;
  /** Buchungsart bei Microsoft-Lizenzen. */
  bookingType?:
    | "jaehrlichVorauszahlung"
    | "jaehrlichVerpflichtung"
    | "monatlichVerpflichtung"
    | "azureMonatlich"
    | null;
  /**
   * SEPPmail.cloud-Optionen am Managed Service (Modus + Mengen).
   * Managed-Service-Preis selbst bleibt unverändert.
   */
  seppmailCloud?: SeppmailCloudLineState | null;
}

/** Zeilenzustand für den SEPPmail.cloud-Konfigurator. */
export interface SeppmailCloudLineState {
  modeId: string;
  options: Record<string, { included: boolean; quantity: number }>;
}

export interface Calculation {
  id: string;
  name: string;
  customer: string;
  /** accountid aus dem CRM, wenn der Kunde darüber gewählt wurde. */
  crmId?: string;
  contactPerson: string;
  type: CalculationType;
  status: CalculationStatus;
  createdBy: string;
  createdAt: string;
  licenseMode: LicenseMode;
  /** Standard-Anzahl für Positionen «pro User». */
  userCount?: number;
  /**
   * Gewählter Rabatt auf das rabattfähige Lizenzportfolio (Sales Guide).
   * 0 = kein Rabatt. Über der Stufe nur mit Freigabe einreichbar.
   */
  licenseDiscountPercent?: number | null;
  /** true = Lead oder Admin hat einen Rabatt über der grünen Stufe freigegeben. */
  licenseDiscountApproved?: boolean;
  /** Vorbelegung aus dem Benutzerprofil, vom Benutzer in der neuen Kalkulation änderbar. */
  defaultBookingType?:
    | "jaehrlichVorauszahlung"
    | "jaehrlichVerpflichtung"
    | "monatlichVerpflichtung";
  /** Stundensatz aus dem Profil. Gilt für Zeilen «pro Stunde», solange kein Snapshot liegt. */
  hourlyRate?: number | null;
  lines: Record<string, LineState>;
}
