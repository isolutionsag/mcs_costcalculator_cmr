/**
 * Zugriff auf die eine Tabelle, die die CLI wirklich gebunden hat: mcs_kalkulation.
 * Die Methode kommt aus generated/services/Mcs_kalkulationsService.ts.
 * Die Spalten dort (Name, Kunde, Snapshot, Preis pro User) sind nicht das
 * Zeilenmodell der App. Die Oberfläche bleibt deshalb auf mock.
 */
import Mcs_kalkulationsService from "../../generated/services/Mcs_kalkulationsService";

export interface PlatformKalkulationHeader {
  id: string;
  name: string;
  customer: string;
}

export async function listPlatformKalkulationen(): Promise<PlatformKalkulationHeader[]> {
  const result = await Mcs_kalkulationsService.ListRecords({
    $select: "mcs_kalkulationid,mcs_name,mcs_kunde",
    $top: 50,
  });
  if (!result.success) {
    throw result.error ?? new Error("Dataverse-Abfrage für mcs_kalkulation ist fehlgeschlagen.");
  }
  return (result.data.value ?? []).map((row) => ({
    id: row.mcs_kalkulationid,
    name: row.mcs_name,
    customer: row.mcs_kunde ?? "",
  }));
}
