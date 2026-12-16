import { PRESALES_FRAGEN, type PresalesFrage } from "./fragen";

/**
 * SOLL-Prozess. Nach den Interviews hier ergänzen, nicht in der Oberfläche.
 * Discovery-Felder kommen aus der Fragenliste, damit eine neue Frage überall mitkommt.
 */
export type SchrittArt = "standard" | "optional" | "entscheidung";

export type FeldArt = "kurz" | "lang";

export interface ProzessFeld {
  id: string;
  label: string;
  art: FeldArt;
  /** Antwort liegt in den Discovery-Fragen, nicht als freier Text. */
  frageId?: string;
}

export interface ProzessSchritt {
  id: string;
  nummer: number;
  name: string;
  art: SchrittArt;
  rolle: string;
  felder: ProzessFeld[];
  /** Bei Nein werden diese Schritte übersprungen. */
  ueberspringt?: string[];
  /** Bei Nein wird die Opportunity geschlossen und der Rest übersprungen. */
  schliesstBeiNein?: boolean;
}

function frageFeld(frage: PresalesFrage): ProzessFeld {
  return { id: frage.id, label: frage.text, art: "lang", frageId: frage.id };
}

const discoveryFelder: ProzessFeld[] = [
  ...PRESALES_FRAGEN.map(frageFeld),
  { id: "notizen", label: "Notizen", art: "lang" },
];

export const PROZESS_SCHRITTE: ProzessSchritt[] = [
  {
    id: "discovery",
    nummer: 1,
    name: "Discovery Call",
    art: "standard",
    rolle: "Sales Lead",
    felder: discoveryFelder,
  },
  {
    id: "zusammenfassung",
    nummer: 2,
    name: "Zusammenfassung des Calls",
    art: "standard",
    rolle: "Agent",
    felder: [
      { id: "zusammenfassung", label: "Zusammenfassung", art: "lang" },
      { id: "offene-fragen", label: "Offene Fragen", art: "lang" },
    ],
  },
  {
    id: "entscheid-weiter",
    nummer: 3,
    name: "Entscheidung: Weiter mit Kunde?",
    art: "entscheidung",
    rolle: "Sales Lead",
    schliesstBeiNein: true,
    felder: [{ id: "begruendung", label: "Begründung", art: "lang" }],
  },
  {
    id: "entscheid-follow-up",
    nummer: 4,
    name: "Entscheidung: Follow-up nötig?",
    art: "entscheidung",
    rolle: "Sales Lead",
    ueberspringt: ["follow-up"],
    felder: [],
  },
  {
    id: "follow-up",
    nummer: 5,
    name: "Follow-up",
    art: "optional",
    rolle: "Sales Lead",
    felder: [
      { id: "geklaerte-fragen", label: "Geklärte Fragen", art: "lang" },
      { id: "notizen", label: "Notizen", art: "lang" },
    ],
  },
  {
    id: "entscheid-envisioning",
    nummer: 6,
    name: "Entscheidung: Envisioning nötig?",
    art: "entscheidung",
    rolle: "Sales Lead",
    ueberspringt: ["envisioning"],
    felder: [],
  },
  {
    id: "envisioning",
    nummer: 7,
    name: "Envisioning",
    art: "optional",
    rolle: "Sales und Solutions Architect",
    felder: [
      { id: "teilnehmende", label: "Teilnehmende", art: "kurz" },
      { id: "notizen", label: "Notizen", art: "lang" },
    ],
  },
  {
    id: "richtpreis",
    nummer: 8,
    name: "Richtpreis-Angebot",
    art: "standard",
    rolle: "Agent",
    felder: [
      { id: "ausgangslage", label: "Ausgangslage", art: "lang" },
      { id: "leistungsumfang", label: "Leistungsumfang", art: "lang" },
      { id: "richtpreis", label: "Richtpreis", art: "kurz" },
      { id: "annahmen", label: "Annahmen", art: "lang" },
      { id: "offene-punkte", label: "Offene Punkte", art: "lang" },
      { id: "dokument", label: "Dokument", art: "lang" },
    ],
  },
  {
    id: "entscheid-csw",
    nummer: 9,
    name: "Entscheidung: CSW nötig?",
    art: "entscheidung",
    rolle: "Sales Lead",
    ueberspringt: ["questionnaire", "workshop"],
    felder: [],
  },
  {
    id: "questionnaire",
    nummer: 10,
    name: "Questionnaire",
    art: "optional",
    rolle: "Agent und Kunde",
    felder: [{ id: "uebersicht", label: "Vorschau", art: "lang" }],
  },
  {
    id: "workshop",
    nummer: 11,
    name: "Workshop (CTW/CSW)",
    art: "optional",
    rolle: "Cloud Architect",
    felder: [
      { id: "ausgangslage", label: "Ausgangslage", art: "lang" },
      { id: "ziele", label: "Ziele", art: "lang" },
      { id: "agenda", label: "Agenda", art: "lang" },
      { id: "themen", label: "Themen", art: "lang" },
      { id: "offene-punkte", label: "Offene Punkte", art: "lang" },
    ],
  },
  {
    id: "solution-design",
    nummer: 12,
    name: "Solution Design",
    art: "optional",
    rolle: "Architekt",
    felder: [
      { id: "workplace", label: "Workplace", art: "lang" },
      { id: "infrastruktur", label: "Infrastruktur", art: "lang" },
    ],
  },
  {
    id: "kostenrechnung",
    nummer: 13,
    name: "Kostenrechnung",
    art: "optional",
    rolle: "Architekt",
    felder: [
      { id: "projektkosten", label: "Projektkosten", art: "kurz" },
      { id: "betriebskosten", label: "Betriebskosten", art: "kurz" },
    ],
  },
  {
    id: "praesentation",
    nummer: 14,
    name: "Präsentation",
    art: "optional",
    rolle: "offen",
    felder: [
      { id: "datum", label: "Datum", art: "kurz" },
      { id: "notizen", label: "Notizen", art: "lang" },
    ],
  },
  {
    id: "angebot",
    nummer: 15,
    name: "Angebot",
    art: "standard",
    rolle: "Agent",
    felder: [
      { id: "angebot", label: "Angebot", art: "lang" },
      { id: "dokument", label: "Dokument", art: "kurz" },
    ],
  },
];

export function schrittById(id: string): ProzessSchritt | undefined {
  return PROZESS_SCHRITTE.find((schritt) => schritt.id === id);
}
