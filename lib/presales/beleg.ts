import { PRESALES_FRAGEN, frageById } from "./fragen";

export type FrageStatus = "offen" | "beantwortet" | "uebersprungen";

export interface FrageAntwort {
  id: string;
  status: FrageStatus;
  /** Kurzfassung, nur gesetzt zusammen mit einem Beleg aus dem Transkript. */
  text: string | null;
  /** Wörtliches Stück aus der Mitschrift. */
  beleg: string | null;
}

export interface AntwortVorschlag {
  id: string;
  text: string;
  beleg: string;
}

const MIN_BELEG = 12;

export function leereAntworten(): FrageAntwort[] {
  return PRESALES_FRAGEN.map((frage) => ({
    id: frage.id,
    status: "offen",
    text: null,
    beleg: null,
  }));
}

export function normalisiere(value: string): string {
  return value.normalize("NFC").replace(/\s+/g, " ").trim().toLocaleLowerCase("de-CH");
}

/** Der Beleg muss wörtlich im Transkript stehen. Kurze Wörter reichen nicht. */
export function belegImTranskript(transcript: string, beleg: string): boolean {
  const quote = beleg.trim();
  if (quote.length < MIN_BELEG) return false;
  return normalisiere(transcript).includes(normalisiere(quote));
}

/**
 * Übernimmt nur Vorschläge mit Beleg im Transkript.
 * Übersprungene und schon belegte Fragen bleiben, bis ein Mensch sie zurücksetzt.
 */
export function uebernehmeVorschlaege(
  aktuell: FrageAntwort[],
  vorschlaege: AntwortVorschlag[],
  transcript: string,
): { antworten: FrageAntwort[]; abgelehnt: string[] } {
  const next = aktuell.map((item) => ({ ...item }));
  const abgelehnt: string[] = [];
  for (const vorschlag of vorschlaege) {
    if (!frageById(vorschlag.id)) {
      abgelehnt.push(vorschlag.id);
      continue;
    }
    const row = next.find((item) => item.id === vorschlag.id);
    if (!row || row.status !== "offen") continue;
    const text = vorschlag.text.trim();
    if (!text || !belegImTranskript(transcript, vorschlag.beleg)) {
      abgelehnt.push(vorschlag.id);
      continue;
    }
    row.status = "beantwortet";
    row.text = text;
    row.beleg = vorschlag.beleg.trim();
  }
  return { antworten: next, abgelehnt };
}

export function setzeStatus(
  aktuell: FrageAntwort[],
  id: string,
  status: "offen" | "uebersprungen",
): FrageAntwort[] {
  return aktuell.map((item) =>
    item.id === id
      ? { ...item, status, text: null, beleg: null }
      : item,
  );
}

export function offeneFragen(antworten: FrageAntwort[]): FrageAntwort[] {
  return antworten.filter((item) => item.status === "offen");
}

export function naechsteFragen(antworten: FrageAntwort[], limit = 3): FrageAntwort[] {
  return offeneFragen(antworten).slice(0, limit);
}
