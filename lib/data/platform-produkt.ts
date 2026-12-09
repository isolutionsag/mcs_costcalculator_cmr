/**
 * Aktive Zeilen aus mcs_produkt. Nur über den generierten Service.
 */
import {
  produktAusDataverse,
  type OberflaechenProdukt,
} from "@/lib/data/oberflaechen-produkt";

const SELECT = [
  "mcs_produktid",
  "mcs_name",
  "mcs_sektor",
  "mcs_art",
  "mcs_einheit",
  "mcs_kundentyp",
  "mcs_zahlungsmodell",
  "mcs_verkaufspreis",
  "mcs_mindestmenge",
  "mcs_mindestpreis",
  "mcs_voraussetzung",
  "mcs_bemerkung",
  "mcs_rabattfaehig",
  "mcs_aktiv",
].join(",");

export async function listPlatformProdukte(): Promise<OberflaechenProdukt[]> {
  const { default: Produkte } = await import("../../generated/services/Mcs_produktsService");
  const rows: OberflaechenProdukt[] = [];
  let skipToken: string | undefined;
  for (;;) {
    const result = await Produkte.ListRecords({
      $select: SELECT,
      $filter: "mcs_aktiv eq true",
      $orderby: "mcs_name asc",
      $top: 500,
      ...(skipToken ? { $skiptoken: skipToken } : {}),
    });
    if (!result.success || result.data == null) {
      const detail =
        result.error instanceof Error ? result.error.message : String(result.error ?? "unbekannt");
      throw new Error(`Produkte lesen: ${detail}`);
    }
    for (const row of result.data.value ?? []) {
      const mapped = produktAusDataverse(row);
      if (mapped.id && mapped.name) rows.push(mapped);
    }
    const next = result.skipToken;
    if (!next || (result.data.value ?? []).length === 0) break;
    skipToken = next;
  }
  return rows;
}
