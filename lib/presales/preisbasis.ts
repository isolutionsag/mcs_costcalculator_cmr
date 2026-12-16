/**
 * Tagessätze und Richtwerte für das Richtpreis-Angebot.
 * Beträge hier ergänzen, sobald Sales sie freigibt. null bleibt eine Lücke.
 */
export interface Preisangabe {
  betrag: number | null;
  hinweis: string;
}

export interface Leistungsart {
  id: string;
  name: string;
  tagessatz: Preisangabe;
  richtwert: Preisangabe;
}

export const PLATZHALTER_HINWEIS = "PLATZHALTER, mit Sales klären";

function platzhalter(): Preisangabe {
  return { betrag: null, hinweis: PLATZHALTER_HINWEIS };
}

export const PREISBASIS: Leistungsart[] = [
  { id: "workplace", name: "Workplace", tagessatz: platzhalter(), richtwert: platzhalter() },
  {
    id: "infrastruktur",
    name: "Infrastruktur",
    tagessatz: platzhalter(),
    richtwert: platzhalter(),
  },
  { id: "workshop", name: "Workshop", tagessatz: platzhalter(), richtwert: platzhalter() },
  { id: "migration", name: "Migration", tagessatz: platzhalter(), richtwert: platzhalter() },
  { id: "betrieb", name: "Betrieb", tagessatz: platzhalter(), richtwert: platzhalter() },
];

export function leistungsartById(
  id: string,
  basis: Leistungsart[] = PREISBASIS,
): Leistungsart | undefined {
  return basis.find((item) => item.id === id);
}
