import type {
  Baustein,
  Calculation,
  CalculationStatus,
  LicenseMode,
  LineState,
  Sector,
  StepDefinition,
} from "@/lib/data/types";
import type { CalculationUpdatePatch } from "./contract";

export const STATUS_ENTWURF = 100000000;
export const STATUS_IN_PRUEFUNG = 100000001;
export const STATUS_FERTIG = 100000002;

export const ORG_PROFIT = 100000000;
export const ORG_NPO = 100000001;

export const FORMAT_ENTSCHEIDUNG = 100000000;
export const FORMAT_AUSWAHL = 100000001;

export interface CcSektorRow {
  cc_sektorid?: string;
  cc_sektor?: string;
  cc_sortierung?: number;
}

export interface CcSchrittRow {
  cc_schrittid?: string;
  cc_schritt?: string;
  cc_sektorid?: string;
  _cc_sektorid_value?: string;
  cc_produkt?: string;
  cc_format?: number;
  cc_sortierung?: number;
  cc_gruppierungnach?: string | null;
  cc_hatprofitnposchalter?: boolean;
}

export const ABRECHNUNG_MONATLICH = 100000000;
export const ABRECHNUNG_EINMALIG = 100000001;

export const PREISMODELL_PRO_EINHEIT = 100000000;
export const PREISMODELL_PAUSCHAL = 100000001;

export const TYP_JA_NEIN = 100000000;
export const TYP_AUSWAHL = 100000001;
export const TYP_MENGE = 100000002;
export const HERKUNFT_EINGABE = 100000000;
export const HERKUNFT_FORMEL = 100000001;

export interface CcBausteinRow {
  cc_bausteinid?: string;
  cc_baustein?: string;
  cc_schrittid?: string;
  _cc_schrittid_value?: string;
  cc_beschreibung?: string | null;
  cc_gruppe?: string | null;
  cc_einheit?: string;
  cc_preis?: number | null;
  cc_preisnpo?: number | null;
  cc_standardmenge?: number | null;
  cc_abrechnung?: number;
  cc_preismodell?: number | null;
  cc_pauschalpreis?: number | null;
  cc_maxrabattprozent?: number | null;
  cc_quelleid?: string | null;
  cc_typ?: number | null;
  cc_auspraegungen?: string | null;
  cc_herkunft?: number | null;
  cc_preisinklincident?: number | null;
  cc_preisexklincident?: number | null;
  cc_incidentschalter?: boolean;
  cc_benchmarkid?: string | null;
  _cc_benchmarkid_value?: string | null;
  cc_aktiv?: boolean;
}

export interface CcKalkulationRow {
  cc_kalkulationid?: string;
  cc_kalkulation?: string;
  cc_kunde?: string;
  cc_ansprechpartner?: string | null;
  cc_organisation?: number;
  cc_status?: number;
  cc_eingereichtam?: string | null;
  createdon?: string;
  owneridname?: string;
}

export interface CcKalkulationszeileRow {
  cc_kalkulationszeileid?: string;
  cc_kalkulationid?: string;
  _cc_kalkulationid_value?: string;
  cc_bausteinid?: string;
  _cc_bausteinid_value?: string;
  cc_enthalten?: boolean;
  cc_menge?: number;
  cc_rabattprozent?: number | null;
  cc_preissnapshot?: number | null;
  cc_preissnapshotnpo?: number | null;
  cc_pauschalpreissnapshot?: number | null;
  cc_preismodell?: number | null;
}

export function mapSectorRow(row: CcSektorRow): Sector {
  const name = row.cc_sektor ?? "Sektor";
  const lower = name.toLowerCase();
  const id = lower.includes("aoaas")
    ? "aoaas"
    : lower.includes("cyber")
      ? "cybersecurity"
      : lower.includes("weitere")
        ? "weitere"
        : "waas";
  return { id, name };
}

export function mapStepRow(row: CcSchrittRow): StepDefinition {
  const sort = row.cc_sortierung ?? 1;
  const format =
    row.cc_format === FORMAT_AUSWAHL ? "auswahl" : "entscheidung";
  return {
    nummer: sort,
    label: row.cc_schritt ?? `Schritt ${sort}`,
    sectorId: "waas",
    product: row.cc_produkt ?? "",
    format,
    productFilter: row.cc_produkt,
    hasProfitNpoSwitch: Boolean(row.cc_hatprofitnposchalter),
    tabs: row.cc_gruppierungnach
      ? row.cc_gruppierungnach.split(",").map((part) => ({
          id: part.trim().toLowerCase(),
          label: part.trim(),
        }))
      : undefined,
    nextLabel: undefined,
  };
}

export function mapBausteinRow(
  row: CcBausteinRow,
  steps: StepDefinition[],
): Baustein {
  const stepId = row._cc_schrittid_value ?? row.cc_schrittid ?? "";
  const step = steps.find((item) => String(item.nummer) === stepId) ?? steps[0];
  const gruppe = row.cc_gruppe?.toLowerCase();
  const pricingModel =
    row.cc_preismodell === PREISMODELL_PAUSCHAL ? "pauschal" : "pro-einheit";
  let auspraegungen: Baustein["auspraegungen"];
  if (row.cc_auspraegungen) {
    try {
      auspraegungen = JSON.parse(row.cc_auspraegungen) as Baustein["auspraegungen"];
    } catch {
      auspraegungen = undefined;
    }
  }
  const typ =
    row.cc_typ === TYP_AUSWAHL
      ? "auswahl"
      : row.cc_typ === TYP_MENGE
        ? "menge"
        : row.cc_typ === TYP_JA_NEIN
          ? "ja_nein"
          : undefined;
  return {
    id: row.cc_bausteinid ?? crypto.randomUUID(),
    sectorId: step?.sectorId === "alle" ? "waas" : (step?.sectorId ?? "waas"),
    product: step?.product ?? "",
    name: row.cc_baustein ?? "Baustein",
    description: row.cc_beschreibung ?? "",
    price: row.cc_preis ?? null,
    priceNpo: row.cc_preisnpo ?? undefined,
    unitLabel: row.cc_einheit ?? "",
    billing:
      row.cc_abrechnung === ABRECHNUNG_EINMALIG ? "einmalig" : "monatlich",
    pricingModel,
    flatPrice: row.cc_pauschalpreis ?? null,
    pricingModelSwitch:
      row.cc_pauschalpreis != null &&
      row.cc_pauschalpreis > 0 &&
      row.cc_preis != null,
    maxDiscountPercent:
      row.cc_maxrabattprozent != null && row.cc_maxrabattprozent > 0
        ? row.cc_maxrabattprozent
        : null,
    addonArea: gruppe || undefined,
    sourceId: row.cc_quelleid ?? null,
    defaultQuantity: row.cc_standardmenge ?? undefined,
    typ,
    auspraegungen,
    herkunft:
      row.cc_herkunft === HERKUNFT_FORMEL
        ? "formel"
        : row.cc_herkunft === HERKUNFT_EINGABE
          ? "eingabe"
          : undefined,
    priceInklIncident: row.cc_preisinklincident ?? undefined,
    priceExklIncident: row.cc_preisexklincident ?? undefined,
    incidentSwitch: Boolean(row.cc_incidentschalter),
    benchmarkId:
      row._cc_benchmarkid_value ?? row.cc_benchmarkid ?? undefined,
  };
}

function mapStatus(value?: number): CalculationStatus {
  if (value === STATUS_IN_PRUEFUNG) return "in-pruefung";
  if (value === STATUS_FERTIG) return "fertig";
  return "entwurf";
}

function mapLicenseMode(value?: number): LicenseMode {
  return value === ORG_NPO ? "npo" : "profit";
}

export function mapCalculationRow(
  row: CcKalkulationRow,
  lines: Record<string, LineState>,
): Calculation {
  return {
    id: row.cc_kalkulationid ?? "",
    name: row.cc_kalkulation ?? "",
    customer: row.cc_kunde ?? "",
    contactPerson: row.cc_ansprechpartner ?? "",
    type: "Managed Services",
    status: mapStatus(row.cc_status),
    createdBy: row.owneridname ?? "",
    createdAt: row.createdon ?? new Date().toISOString(),
    licenseMode: mapLicenseMode(row.cc_organisation),
    lines,
  };
}

export function mapCalculationToWrite(
  patch: CalculationUpdatePatch & {
    name?: string;
    customer?: string;
    contactPerson?: string;
  },
): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  if (patch.name != null) out.cc_kalkulation = patch.name;
  if (patch.customer != null) out.cc_kunde = patch.customer;
  if (patch.contactPerson != null) out.cc_ansprechpartner = patch.contactPerson;
  if (patch.licenseMode != null) {
    out.cc_organisation =
      patch.licenseMode === "npo" ? ORG_NPO : ORG_PROFIT;
  }
  if (patch.status != null) {
    out.cc_status =
      patch.status === "in-pruefung"
        ? STATUS_IN_PRUEFUNG
        : patch.status === "fertig"
          ? STATUS_FERTIG
          : STATUS_ENTWURF;
  }
  return out;
}

export function mapLineRow(
  row: CcKalkulationszeileRow,
): { bausteinId: string; line: LineState } | null {
  const bausteinId = row._cc_bausteinid_value ?? row.cc_bausteinid;
  if (!bausteinId) return null;
  return {
    bausteinId,
    line: {
      included: Boolean(row.cc_enthalten),
      quantity: row.cc_menge ?? 0,
      discountPercent: row.cc_rabattprozent ?? null,
      pricingModel:
        row.cc_preismodell === PREISMODELL_PAUSCHAL
          ? "pauschal"
          : row.cc_preismodell === PREISMODELL_PRO_EINHEIT
            ? "pro-einheit"
            : undefined,
      priceSnapshot: row.cc_preissnapshot ?? null,
      priceSnapshotNpo: row.cc_preissnapshotnpo ?? null,
      flatPriceSnapshot: row.cc_pauschalpreissnapshot ?? null,
    },
  };
}

export function mapLineToWrite(
  calculationId: string,
  bausteinId: string,
  line: LineState,
): Record<string, unknown> {
  return {
    cc_kalkulationszeile: bausteinId,
    "tina.r@example.net": `/cc_kalkulations(${calculationId})`,
    "frank.g@example.org": `/cc_bausteins(${bausteinId})`,
    cc_enthalten: line.included,
    cc_menge: line.quantity,
    cc_rabattprozent: line.discountPercent,
    cc_preismodell:
      line.pricingModel === "pauschal"
        ? PREISMODELL_PAUSCHAL
        : line.pricingModel === "pro-einheit"
          ? PREISMODELL_PRO_EINHEIT
          : null,
    cc_preissnapshot: line.priceSnapshot ?? null,
    cc_preissnapshotnpo: line.priceSnapshotNpo ?? null,
    cc_pauschalpreissnapshot: line.flatPriceSnapshot ?? null,
  };
}
