import type { LicenseMode } from "@/lib/data/types";

/** Dataverse-Choice mcs_rolle. */
export const ROLLE_VALUE = {
  verkaeufer: 100000000,
  lead: 100000001,
  admin: 100000002,
} as const;

/** Dataverse-Choice mcs_standardkundentyp. Dieselben Zahlen wie mcs_lizenzmodus. */
export const KUNDENTYP_VALUE = {
  profit: 100000000,
  npo: 100000001,
} as const;

/** Dataverse-Choice mcs_standardzahlungsmodell. Dieselben Zahlen wie mcs_buchungsart. */
export const ZAHLUNGSMODELL_VALUE = {
  jaehrlichVorauszahlung: 100000000,
  jaehrlichVerpflichtung: 100000001,
  monatlichVerpflichtung: 100000002,
} as const;

export type Rolle = keyof typeof ROLLE_VALUE;
export type StandardZahlungsmodell = keyof typeof ZAHLUNGSMODELL_VALUE;

export interface Benutzerprofil {
  id: string;
  name: string;
  entraObjectId: string;
  anzeigename: string;
  rolle: Rolle;
  standardKundentyp: LicenseMode;
  standardZahlungsmodell: StandardZahlungsmodell;
  stundensatz: number;
}

export interface ProfileUser {
  fullName: string;
  objectId: string;
}

export interface BenutzerprofilPatch {
  anzeigename?: string;
  rolle?: Rolle;
  standardKundentyp?: LicenseMode;
  standardZahlungsmodell?: StandardZahlungsmodell;
  stundensatz?: number;
}

export interface CalculationDefaults {
  licenseMode: LicenseMode;
  defaultBookingType: StandardZahlungsmodell;
  createdBy: string;
}

const DEFAULT_HOURLY_RATE = 210;

export function roundRate(value: number): number {
  if (!Number.isFinite(value) || value < 0) return 0;
  return Math.round(value * 100) / 100;
}

export function newBenutzerprofil(user: ProfileUser, id = ""): Benutzerprofil {
  const name = user.fullName.trim() || "Unbekannt";
  return {
    id,
    name,
    entraObjectId: user.objectId,
    anzeigename: name,
    rolle: "verkaeufer",
    standardKundentyp: "profit",
    standardZahlungsmodell: "jaehrlichVorauszahlung",
    stundensatz: DEFAULT_HOURLY_RATE,
  };
}

/** Vorhandenes Profil zur Object-ID, sonst ein neues mit Rolle Verkäufer. */
export function ensureProfile(
  existing: Benutzerprofil | null,
  user: ProfileUser,
): { profile: Benutzerprofil; created: boolean } {
  if (existing && existing.entraObjectId === user.objectId) {
    return { profile: existing, created: false };
  }
  return { profile: newBenutzerprofil(user), created: true };
}

export function canEditRole(rolle: Rolle): boolean {
  return rolle === "admin";
}

export function showsApprovals(rolle: Rolle): boolean {
  return rolle === "lead" || rolle === "admin";
}

export function canPreisabgleich(rolle: Rolle): boolean {
  return rolle === "admin";
}

export function canApprove(rolle: Rolle, band: DiscountBand): boolean {
  return band === "freigabe" && showsApprovals(rolle);
}

export type DiscountBand = "gruen" | "freigabe" | "rot";

/** Höchste Katalogstufe. Darüber ist der Rabatt rot und für alle gesperrt. */
export function catalogDiscountCeiling(mode: LicenseMode): number {
  return mode === "npo" ? 5 : 15;
}

export function discountBand(
  entered: number,
  greenMax: number,
  ceiling: number,
): DiscountBand {
  const value = Number.isFinite(entered) ? Math.max(0, entered) : 0;
  if (value > ceiling) return "rot";
  if (value > greenMax) return "freigabe";
  return "gruen";
}

export function submitAllowed(band: DiscountBand, approved: boolean): boolean {
  if (band === "rot") return false;
  if (band === "gruen") return true;
  return approved;
}

export function applyProfilePatch(
  current: Benutzerprofil,
  patch: BenutzerprofilPatch,
): { ok: true; profile: Benutzerprofil } | { ok: false; reason: "role" } {
  if (patch.rolle && patch.rolle !== current.rolle && !canEditRole(current.rolle)) {
    return { ok: false, reason: "role" };
  }
  const anzeigename = patch.anzeigename?.trim();
  return {
    ok: true,
    profile: {
      ...current,
      ...(anzeigename ? { anzeigename } : {}),
      ...(patch.rolle ? { rolle: patch.rolle } : {}),
      ...(patch.standardKundentyp ? { standardKundentyp: patch.standardKundentyp } : {}),
      ...(patch.standardZahlungsmodell
        ? { standardZahlungsmodell: patch.standardZahlungsmodell }
        : {}),
      ...(patch.stundensatz != null
        ? { stundensatz: roundRate(patch.stundensatz) }
        : {}),
    },
  };
}

export function defaultsForNewCalculation(profile: Benutzerprofil): CalculationDefaults {
  return {
    licenseMode: profile.standardKundentyp,
    defaultBookingType: profile.standardZahlungsmodell,
    createdBy: profile.anzeigename.trim() || profile.name,
  };
}

export function rolleFromChoice(value: number | undefined): Rolle {
  if (value === ROLLE_VALUE.lead) return "lead";
  if (value === ROLLE_VALUE.admin) return "admin";
  return "verkaeufer";
}

export function kundentypFromChoice(value: number | undefined): LicenseMode {
  return value === KUNDENTYP_VALUE.npo ? "npo" : "profit";
}

export function zahlungsmodellFromChoice(value: number | undefined): StandardZahlungsmodell {
  if (value === ZAHLUNGSMODELL_VALUE.jaehrlichVerpflichtung) return "jaehrlichVerpflichtung";
  if (value === ZAHLUNGSMODELL_VALUE.monatlichVerpflichtung) return "monatlichVerpflichtung";
  return "jaehrlichVorauszahlung";
}

export function lineDiscountIsRed(
  lines: Record<string, { included?: boolean; discountPercent?: number | null } | undefined>,
  catalog: Array<{ id: string; maxDiscountPercent?: number | null }>,
): boolean {
  for (const baustein of catalog) {
    const line = lines[baustein.id];
    if (!line?.included || line.discountPercent == null) continue;
    const max = baustein.maxDiscountPercent ?? 0;
    if (line.discountPercent > max) return true;
  }
  return false;
}
