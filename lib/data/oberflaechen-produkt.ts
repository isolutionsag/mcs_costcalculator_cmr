/**
 * Produkt, wie es die Oberfläche filtert.
 * Mock baut es aus den Importzeilen, platform aus mcs_produkt.
 */
import {
  Mcs_produktsmcs_art,
  Mcs_produktsmcs_einheit,
  Mcs_produktsmcs_kundentyp,
  Mcs_produktsmcs_sektor,
  Mcs_produktsmcs_zahlungsmodell,
} from "../../generated/models/Mcs_produktsModel";
import type { ProduktRow } from "@/lib/data/produkt-import/rows";
import type {
  Art,
  Einheit,
  Kundentyp,
  Sektor,
  Zahlungsmodell,
} from "@/lib/data/produkt-import/choices";
import type { Baustein, SectorId, StepDefinition } from "@/lib/data/types";

export interface OberflaechenProdukt {
  id: string;
  name: string;
  sektor: string;
  art: string;
  einheit: string;
  kundentyp: string;
  zahlungsmodell: string;
  verkaufspreis: number | null;
  mindestmenge: number | null;
  mindestpreis: number | null;
  voraussetzung: string;
  bemerkung: string;
  rabattfaehig: boolean;
  aktiv: boolean;
}

export interface ProduktFilter {
  query?: string;
  sektor?: string;
  art?: string;
  kundentyp?: string;
  zahlungsmodell?: string;
}

const ALLE = "alle";

type ChoiceMap = Record<number, string>;

function labelOf(map: ChoiceMap, value: number | undefined): string {
  if (value == null) return "";
  return map[value] ?? "";
}

export function filterProdukte(
  rows: readonly OberflaechenProdukt[],
  filter: ProduktFilter = {},
): OberflaechenProdukt[] {
  const query = filter.query?.trim().toLowerCase() ?? "";
  return rows.filter((row) => {
    if (!row.aktiv) return false;
    if (filter.sektor && filter.sektor !== ALLE && row.sektor !== filter.sektor) return false;
    if (filter.art && filter.art !== ALLE && row.art !== filter.art) return false;
    if (filter.kundentyp && filter.kundentyp !== ALLE && row.kundentyp !== filter.kundentyp) {
      return false;
    }
    if (filter.zahlungsmodell && filter.zahlungsmodell !== ALLE) {
      const modell = filter.zahlungsmodell === "ohne" ? "" : filter.zahlungsmodell;
      if (row.zahlungsmodell !== modell) return false;
    }
    if (!query) return true;
    const hay = `${row.name} ${row.bemerkung} ${row.voraussetzung}`.toLowerCase();
    return hay.includes(query);
  });
}

export function produktAusImportzeile(row: ProduktRow): OberflaechenProdukt {
  return {
    id: `${row.Name}\t${row.Kundentyp}\t${row.Zahlungsmodell}`,
    name: row.Name,
    sektor: row.Sektor,
    art: row.Art,
    einheit: row.Einheit,
    kundentyp: row.Kundentyp,
    zahlungsmodell: row.Zahlungsmodell,
    verkaufspreis: row.Verkaufspreis,
    mindestmenge: row.Mindestmenge,
    mindestpreis: row.Mindestpreis,
    voraussetzung: row.Voraussetzung,
    bemerkung: row.Bemerkung,
    rabattfaehig: row.Rabattfaehig === "Ja",
    aktiv: row.Aktiv === "Ja",
  };
}

export function produktAusDataverse(row: {
  mcs_produktid?: string;
  mcs_name?: string;
  mcs_sektor?: number;
  mcs_art?: number;
  mcs_einheit?: number;
  mcs_kundentyp?: number;
  mcs_zahlungsmodell?: number;
  mcs_verkaufspreis?: number | null;
  mcs_mindestmenge?: number | null;
  mcs_mindestpreis?: number | null;
  mcs_voraussetzung?: string | null;
  mcs_bemerkung?: string | null;
  mcs_rabattfaehig?: boolean;
  mcs_aktiv?: boolean;
}): OberflaechenProdukt {
  return {
    id: row.mcs_produktid ?? "",
    name: row.mcs_name?.trim() ?? "",
    sektor: labelOf(Mcs_produktsmcs_sektor, row.mcs_sektor),
    art: labelOf(Mcs_produktsmcs_art, row.mcs_art),
    einheit: labelOf(Mcs_produktsmcs_einheit, row.mcs_einheit),
    kundentyp: labelOf(Mcs_produktsmcs_kundentyp, row.mcs_kundentyp),
    zahlungsmodell: labelOf(Mcs_produktsmcs_zahlungsmodell, row.mcs_zahlungsmodell),
    verkaufspreis: row.mcs_verkaufspreis ?? null,
    mindestmenge: row.mcs_mindestmenge ?? null,
    mindestpreis: row.mcs_mindestpreis ?? null,
    voraussetzung: row.mcs_voraussetzung?.trim() ?? "",
    bemerkung: row.mcs_bemerkung?.trim() ?? "",
    rabattfaehig: row.mcs_rabattfaehig === true,
    aktiv: row.mcs_aktiv !== false,
  };
}

function bookingKey(modell: string):
  | "jaehrlichVorauszahlung"
  | "jaehrlichVerpflichtung"
  | "monatlichVerpflichtung"
  | "azureMonatlich"
  | null {
  if (modell === "Yearly Prepaid") return "jaehrlichVorauszahlung";
  if (modell === "Yearly Commitment") return "jaehrlichVerpflichtung";
  if (modell === "Monthly Commitment") return "monatlichVerpflichtung";
  if (modell === "") return "azureMonatlich";
  return null;
}

function schrittFelder(produkt: OberflaechenProdukt): { sectorId: SectorId; product: string } {
  if (produkt.art === "Lizenz") return { sectorId: "waas", product: "Lizenzen" };
  if (produkt.art === "Addon") return { sectorId: "waas", product: "Addons" };
  if (produkt.art === "Azure-Position" || produkt.sektor === "AOaaS Azure") {
    return { sectorId: "aoaas", product: "Services" };
  }
  if (produkt.sektor === "Cybersecurity") return { sectorId: "cybersecurity", product: "Services" };
  return { sectorId: "waas", product: "Services" };
}

export function produktToBaustein(produkt: OberflaechenProdukt): Baustein {
  const step = schrittFelder(produkt);
  const pauschal = produkt.einheit === "pauschal pro Monat";
  const key = produkt.art === "Lizenz" ? bookingKey(produkt.zahlungsmodell) : null;
  const side = key ? { [key]: produkt.verkaufspreis } : null;
  return {
    id: produkt.id,
    sectorId: step.sectorId,
    product: step.product,
    name: produkt.name,
    description: produkt.bemerkung || produkt.voraussetzung,
    price: produkt.kundentyp === "NPO" ? null : produkt.verkaufspreis,
    priceNpo: produkt.kundentyp === "NPO" ? produkt.verkaufspreis : null,
    unitLabel: produkt.einheit,
    billing: produkt.einheit === "einmalig" ? "einmalig" : "monatlich",
    pricingModel: pauschal ? "pauschal" : "pro-einheit",
    flatPrice: produkt.mindestpreis ?? (pauschal ? produkt.verkaufspreis : null),
    minimumQuantity: produkt.mindestmenge,
    maxDiscountPercent: produkt.rabattfaehig ? 100 : null,
    rabattfaehig: produkt.rabattfaehig,
    preisOffen: produkt.verkaufspreis == null && produkt.mindestpreis == null,
    bookingPrices: side
      ? {
          kommerziell: produkt.kundentyp === "NPO" ? null : side,
          npo: produkt.kundentyp === "Kommerziell" ? null : side,
        }
      : null,
  };
}

export function bausteinPasstZuSchritt(
  baustein: Pick<Baustein, "sectorId" | "product" | "addonArea">,
  step: StepDefinition,
  options?: { addonArea?: string },
): boolean {
  if (!step.productFilter || step.sectorId === "alle") return false;
  if (baustein.sectorId !== step.sectorId) return false;
  if (baustein.product !== step.productFilter) return false;
  if (options?.addonArea) return baustein.addonArea === options.addonArea;
  return true;
}

export type { Art, Einheit, Kundentyp, Sektor, Zahlungsmodell };
