/**
 * Abbildung zwischen der App und den Spalten, die in der Umgebung stehen.
 * Keine weiteren logischen Namen.
 */
import type {
  Mcs_kalkulationsmcs_lizenzmodus,
  Mcs_kalkulationsmcs_status,
  Mcs_kalkulationsmcs_typ,
} from "../../generated/models/Mcs_kalkulationsModel";
import type {
  Mcs_kalkulationspositionsmcs_buchungsart,
  Mcs_kalkulationspositionsmcs_herkunft,
  Mcs_kalkulationspositionsmcs_preismodell,
} from "../../generated/models/Mcs_kalkulationspositionsModel";
import type {
  Calculation,
  CalculationStatus,
  CalculationType,
  LicenseMode,
  LineState,
  PricingModel,
} from "@/lib/data/types";
import type { LicenseBookingType } from "@/lib/data/produkte";

export const KALKULATION_STATUS = {
  Entwurf: 861570000,
  Abgeschlossen: 861570001,
  PruefungOffen: 861570002,
  Freigegeben: 861570003,
  Abgelehnt: 861570004,
} as const;

export const KALKULATION_TYP = {
  Betrieb: 100000000,
  Projekt: 100000001,
  Rahmenvertrag: 100000002,
} as const;

export const LIZENZMODUS = {
  Kommerziell: 100000000,
  NPO: 100000001,
} as const;

export const PREISMODELL = {
  ProUser: 100000000,
  Pauschal: 100000001,
} as const;

export const BUCHUNGSART = {
  JaehrlichVorauszahlung: 100000000,
  JaehrlichVerpflichtung: 100000001,
  MonatlichVerpflichtung: 100000002,
  AzureMonatlich: 100000003,
} as const;

export const POSITION_HERKUNFT = {
  Manuell: 100000000,
  Agent: 100000001,
  Vorschlag: 100000002,
} as const;

export const ENTITY_SET = {
  kalkulation: "mcs_kalkulations",
  produkt: "mcs_produkts",
} as const;

export function statusToChoice(status: CalculationStatus): Mcs_kalkulationsmcs_status {
  switch (status) {
    case "in-pruefung":
      return KALKULATION_STATUS.PruefungOffen;
    case "fertig":
      return KALKULATION_STATUS.Freigegeben;
    case "fehler":
      return KALKULATION_STATUS.Abgelehnt;
    default:
      return KALKULATION_STATUS.Entwurf;
  }
}

export function choiceToStatus(value: number | undefined): CalculationStatus {
  switch (value) {
    case KALKULATION_STATUS.PruefungOffen:
      return "in-pruefung";
    case KALKULATION_STATUS.Freigegeben:
    case KALKULATION_STATUS.Abgeschlossen:
      return "fertig";
    case KALKULATION_STATUS.Abgelehnt:
      return "fehler";
    default:
      return "entwurf";
  }
}

export function typeToChoice(type: CalculationType): Mcs_kalkulationsmcs_typ {
  if (type === "Projekt") return KALKULATION_TYP.Projekt;
  if (type === "Rahmenvertrag") return KALKULATION_TYP.Rahmenvertrag;
  return KALKULATION_TYP.Betrieb;
}

export function choiceToType(value: number | undefined): CalculationType {
  if (value === KALKULATION_TYP.Projekt) return "Projekt";
  if (value === KALKULATION_TYP.Rahmenvertrag) return "Rahmenvertrag";
  return "Managed Services";
}

export function licenseModeToChoice(mode: LicenseMode): Mcs_kalkulationsmcs_lizenzmodus {
  return mode === "npo" ? LIZENZMODUS.NPO : LIZENZMODUS.Kommerziell;
}

export function choiceToLicenseMode(value: number | undefined): LicenseMode {
  return value === LIZENZMODUS.NPO ? "npo" : "profit";
}

export function pricingModelToChoice(
  model: PricingModel,
): Mcs_kalkulationspositionsmcs_preismodell {
  return model === "pauschal" ? PREISMODELL.Pauschal : PREISMODELL.ProUser;
}

export function choiceToPricingModel(value: number | undefined): PricingModel | undefined {
  if (value === PREISMODELL.ProUser) return "pro-einheit";
  if (value === PREISMODELL.Pauschal) return "pauschal";
  return undefined;
}

export function bookingTypeToChoice(
  booking: LicenseBookingType,
): Mcs_kalkulationspositionsmcs_buchungsart {
  switch (booking) {
    case "jaehrlichVerpflichtung":
      return BUCHUNGSART.JaehrlichVerpflichtung;
    case "monatlichVerpflichtung":
      return BUCHUNGSART.MonatlichVerpflichtung;
    case "azureMonatlich":
      return BUCHUNGSART.AzureMonatlich;
    default:
      return BUCHUNGSART.JaehrlichVorauszahlung;
  }
}

export function choiceToBookingType(value: number | undefined): LicenseBookingType | undefined {
  switch (value) {
    case BUCHUNGSART.JaehrlichVorauszahlung:
      return "jaehrlichVorauszahlung";
    case BUCHUNGSART.JaehrlichVerpflichtung:
      return "jaehrlichVerpflichtung";
    case BUCHUNGSART.MonatlichVerpflichtung:
      return "monatlichVerpflichtung";
    case BUCHUNGSART.AzureMonatlich:
      return "azureMonatlich";
    default:
      return undefined;
  }
}

export function lookupBind(entitySet: string, id: string): string {
  return `/${entitySet}(${id})`;
}

export interface KalkulationWrite {
  mcs_name: string;
  mcs_kunde: string;
  mcs_crmid?: string;
  mcs_ansprechpartner: string;
  mcs_status: Mcs_kalkulationsmcs_status;
  mcs_rabattinprozent?: number;
  mcs_typ?: Mcs_kalkulationsmcs_typ;
  mcs_lizenzmodus?: Mcs_kalkulationsmcs_lizenzmodus;
  statecode: 0;
}

export function kalkulationToWrite(input: {
  name: string;
  customer: string;
  crmId?: string;
  contactPerson: string;
  status: CalculationStatus;
  type?: CalculationType;
  licenseMode?: LicenseMode;
  licenseDiscountPercent?: number | null;
}): KalkulationWrite {
  const typ = input.type ? typeToChoice(input.type) : undefined;
  const crmId = input.crmId?.trim();
  return {
    mcs_name: input.name.trim(),
    mcs_kunde: input.customer.trim(),
    ...(crmId ? { mcs_crmid: crmId } : {}),
    mcs_ansprechpartner: input.contactPerson.trim(),
    mcs_status: statusToChoice(input.status),
    ...(input.licenseDiscountPercent != null
      ? { mcs_rabattinprozent: input.licenseDiscountPercent }
      : {}),
    ...(typ != null ? { mcs_typ: typ } : {}),
    ...(input.licenseMode != null ? { mcs_lizenzmodus: licenseModeToChoice(input.licenseMode) } : {}),
    statecode: 0,
  };
}

export interface PositionWrite {
  mcs_newcolumn: string;
  "mcs_KalkulationId@odata.bind": string;
  "mcs_ProduktId@odata.bind"?: string;
  mcs_menge: number;
  mcs_rabattprozent?: number;
  mcs_einzelpreis?: number;
  mcs_zeilentotal?: number;
  mcs_preismodell?: Mcs_kalkulationspositionsmcs_preismodell;
  mcs_npopreis?: number;
  mcs_buchungsart?: Mcs_kalkulationspositionsmcs_buchungsart;
  mcs_incidentmanagement?: boolean;
  mcs_herkunft: Mcs_kalkulationspositionsmcs_herkunft;
  statecode: 0;
}

export function positionToWrite(
  calculationId: string,
  bausteinId: string,
  line: LineState,
  produktId?: string,
): PositionWrite {
  const einzelpreis = line.priceSnapshot ?? line.flatPriceSnapshot ?? undefined;
  const rabatt = line.discountPercent ?? 0;
  const zeilentotal =
    einzelpreis != null ? Math.round(line.quantity * einzelpreis * (1 - rabatt / 100) * 100) / 100 : undefined;
  return {
    mcs_newcolumn: bausteinId,
    "mcs_KalkulationId@odata.bind": lookupBind(ENTITY_SET.kalkulation, calculationId),
    ...(produktId
      ? { "mcs_ProduktId@odata.bind": lookupBind(ENTITY_SET.produkt, produktId) }
      : {}),
    mcs_menge: line.quantity,
    ...(line.discountPercent != null ? { mcs_rabattprozent: line.discountPercent } : {}),
    ...(einzelpreis != null ? { mcs_einzelpreis: einzelpreis } : {}),
    ...(zeilentotal != null ? { mcs_zeilentotal: zeilentotal } : {}),
    ...(line.pricingModel != null ? { mcs_preismodell: pricingModelToChoice(line.pricingModel) } : {}),
    ...(line.priceSnapshotNpo != null ? { mcs_npopreis: line.priceSnapshotNpo } : {}),
    ...(line.bookingType != null ? { mcs_buchungsart: bookingTypeToChoice(line.bookingType) } : {}),
    ...(line.incidentManagement != null
      ? { mcs_incidentmanagement: line.incidentManagement }
      : {}),
    mcs_herkunft: POSITION_HERKUNFT.Manuell,
    statecode: 0,
  };
}

export interface KalkulationRow {
  mcs_kalkulationid?: string;
  mcs_name?: string;
  mcs_kunde?: string;
  mcs_crmid?: string;
  mcs_ansprechpartner?: string;
  mcs_status?: number;
  mcs_typ?: number;
  mcs_lizenzmodus?: number;
  mcs_rabattinprozent?: number;
  createdon?: string;
  owneridname?: string;
}

export interface PositionRow {
  mcs_kalkulationspositionid?: string;
  mcs_newcolumn?: string;
  mcs_menge?: number;
  mcs_rabattprozent?: number | null;
  mcs_einzelpreis?: number | null;
  mcs_preismodell?: number;
  mcs_npopreis?: number | null;
  mcs_buchungsart?: number;
  mcs_incidentmanagement?: boolean;
  _mcs_kalkulationid_value?: string;
}

export function rowToCalculation(
  row: KalkulationRow,
  lines: Record<string, LineState>,
): Calculation {
  return {
    id: row.mcs_kalkulationid ?? "",
    name: row.mcs_name ?? "",
    customer: row.mcs_kunde ?? "",
    crmId: row.mcs_crmid || undefined,
    contactPerson: row.mcs_ansprechpartner ?? "",
    type: choiceToType(row.mcs_typ),
    status: choiceToStatus(row.mcs_status),
    createdBy: row.owneridname ?? "",
    createdAt: row.createdon ?? "",
    licenseMode: choiceToLicenseMode(row.mcs_lizenzmodus),
    licenseDiscountPercent: row.mcs_rabattinprozent ?? null,
    lines,
  };
}

export function rowToLine(row: PositionRow): { bausteinId: string; line: LineState } | null {
  const bausteinId = row.mcs_newcolumn?.trim();
  if (!bausteinId) return null;
  const pricingModel = choiceToPricingModel(row.mcs_preismodell);
  const bookingType = choiceToBookingType(row.mcs_buchungsart);
  return {
    bausteinId,
    line: {
      included: true,
      quantity: row.mcs_menge ?? 0,
      discountPercent: row.mcs_rabattprozent ?? null,
      priceSnapshot: row.mcs_einzelpreis ?? null,
      priceSnapshotNpo: row.mcs_npopreis ?? null,
      ...(pricingModel != null ? { pricingModel } : {}),
      ...(bookingType != null ? { bookingType } : {}),
      ...(row.mcs_incidentmanagement != null
        ? { incidentManagement: row.mcs_incidentmanagement }
        : {}),
    },
  };
}
