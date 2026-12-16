/**
 * Lesen und Schreiben von mcs_benutzerprofil über den generierten CMR-Service.
 */
import { ApiError } from "@/lib/api/contract";
import type { Mcs_benutzerprofils } from "../../generated/models/Mcs_benutzerprofilsModel";
import {
  KUNDENTYP_VALUE,
  ROLLE_VALUE,
  ZAHLUNGSMODELL_VALUE,
  kundentypFromChoice,
  rolleFromChoice,
  zahlungsmodellFromChoice,
  type Benutzerprofil,
} from "@/lib/profile/profil";

interface Operation<T> {
  success: boolean;
  data?: T;
  error?: unknown;
}

function detail(error: unknown): string {
  if (error instanceof Error) return error.message;
  if (error == null) return "unbekannt";
  return typeof error === "string" ? error : JSON.stringify(error);
}

function unwrap<T>(result: Operation<T>, action: string): T {
  if (!result.success || result.data == null) {
    throw new ApiError(`${action}: ${detail(result.error)}`, "unknown");
  }
  return result.data;
}

async function service() {
  const { default: Profil } = await import(
    "../../generated/services/Mcs_benutzerprofilsService"
  );
  return Profil;
}

function odataText(value: string): string {
  return value.replaceAll("'", "''");
}

function rowToProfile(row: Mcs_benutzerprofils): Benutzerprofil {
  return {
    id: row.mcs_benutzerprofilid,
    name: row.mcs_name ?? "",
    entraObjectId: row.mcs_entraobjectid ?? "",
    anzeigename: row.mcs_anzeigename?.trim() || row.mcs_name || "",
    rolle: rolleFromChoice(row.mcs_rolle),
    standardKundentyp: kundentypFromChoice(row.mcs_standardkundentyp),
    standardZahlungsmodell: zahlungsmodellFromChoice(row.mcs_standardzahlungsmodell),
    stundensatz: row.mcs_stundensatz ?? 0,
  };
}

const SELECT = [
  "mcs_benutzerprofilid",
  "mcs_name",
  "mcs_entraobjectid",
  "mcs_anzeigename",
  "mcs_rolle",
  "mcs_standardkundentyp",
  "mcs_standardzahlungsmodell",
  "mcs_stundensatz",
].join(",");

export async function findProfilByObjectId(objectId: string): Promise<Benutzerprofil | null> {
  const Profil = await service();
  const result = await Profil.ListRecords({
    $select: SELECT,
    $filter: `mcs_entraobjectid eq '${odataText(objectId)}'`,
    $top: 1,
  });
  if (!result.success) {
    throw new ApiError(`Profil lesen: ${detail(result.error)}`, "unknown");
  }
  const row = result.data?.value?.[0];
  return row ? rowToProfile(row) : null;
}

export async function createProfil(profile: Benutzerprofil): Promise<Benutzerprofil> {
  const Profil = await service();
  const result = await Profil.CreateRecord({
    mcs_name: profile.name,
    mcs_entraobjectid: profile.entraObjectId,
    mcs_anzeigename: profile.anzeigename,
    mcs_rolle: ROLLE_VALUE[profile.rolle],
    mcs_standardkundentyp: KUNDENTYP_VALUE[profile.standardKundentyp],
    mcs_standardzahlungsmodell: ZAHLUNGSMODELL_VALUE[profile.standardZahlungsmodell],
    mcs_stundensatz: profile.stundensatz,
    statecode: 0,
  });
  return rowToProfile(unwrap(result, "Profil anlegen"));
}

export async function updateProfil(profile: Benutzerprofil): Promise<Benutzerprofil> {
  const Profil = await service();
  const result = await Profil.UpdateRecord(profile.id, {
    mcs_name: profile.name,
    mcs_anzeigename: profile.anzeigename,
    mcs_rolle: ROLLE_VALUE[profile.rolle],
    mcs_standardkundentyp: KUNDENTYP_VALUE[profile.standardKundentyp],
    mcs_standardzahlungsmodell: ZAHLUNGSMODELL_VALUE[profile.standardZahlungsmodell],
    mcs_stundensatz: profile.stundensatz,
  });
  return rowToProfile(unwrap(result, "Profil speichern"));
}
