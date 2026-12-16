import type { LicenseMode } from "@/lib/data/types";
import type { FrageAntwort } from "./beleg";

export interface PresalesFakten {
  customer: string | null;
  contactPerson: string | null;
  userCount: number | null;
  licenseMode: LicenseMode | null;
  diensteText: string | null;
}

function belegt(antworten: FrageAntwort[], id: string): FrageAntwort | null {
  const row = antworten.find((item) => item.id === id);
  if (!row || row.status !== "beantwortet" || !row.beleg || !row.text) return null;
  return row;
}

function zahlAusBeleg(beleg: string): number | null {
  const match = beleg.match(/\d{1,6}/);
  if (!match) return null;
  const value = Number(match[0]);
  if (!Number.isInteger(value) || value < 1) return null;
  return value;
}

/** Kundentyp nur, wenn der Beleg eindeutig eines von beiden sagt. */
export function kundentypAusBeleg(beleg: string): LicenseMode | null {
  const text = beleg.toLocaleLowerCase("de-CH");
  const npo = /npo|non-?profit|gemeinnütz|stiftung/.test(text);
  const profit = /kommerziell|unternehmen|gmbh| ag\b/.test(text);
  if (npo === profit) return null;
  return npo ? "npo" : "profit";
}

/** Zahlen und Kundentyp kommen aus dem Beleg, nicht aus einer freien Zusammenfassung. */
export function faktenAusAntworten(antworten: FrageAntwort[]): PresalesFakten {
  const firma = belegt(antworten, "firma");
  const personen = belegt(antworten, "personen");
  const user = belegt(antworten, "anzahl-user");
  const typ = belegt(antworten, "kundentyp");
  const dienste = belegt(antworten, "dienste");
  return {
    customer: firma?.text ?? null,
    contactPerson: personen?.text ?? null,
    userCount: user ? zahlAusBeleg(user.beleg ?? "") : null,
    licenseMode: typ ? kundentypAusBeleg(typ.beleg ?? "") : null,
    diensteText: dienste?.text ?? null,
  };
}
