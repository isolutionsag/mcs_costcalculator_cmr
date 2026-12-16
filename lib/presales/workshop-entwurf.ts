import { z } from "zod";
import type { PresalesFall } from "./fall";
import { speichereFelder, standVon } from "./schritt-stand";

const agendaSchema = z.object({
  zeit: z.string(),
  punkt: z.string(),
});

/** Struktur vom Modell. Zeiten stehen in der Agenda, der Text bleibt bearbeitbar. */
export const workshopModellSchema = z.object({
  ausgangslage: z.string(),
  ziele: z.string(),
  agenda: z.array(agendaSchema),
  themen: z.array(z.string()),
  offenePunkte: z.array(z.string()),
});

export type WorkshopModell = z.infer<typeof workshopModellSchema>;

export interface WorkshopEntwurf {
  ausgangslage: string;
  ziele: string;
  agenda: string;
  themen: string;
  offenePunkte: string;
}

export function workshopSystemPrompt(): string {
  return [
    "Du bereitest einen Workshop (CTW/CSW) aus den bekannten Angaben der Opportunity vor.",
    "Nutze die Antworten des Questionnaires, wenn sie in den Angaben stehen.",
    "ausgangslage beschreibt die Lage des Kunden aus den Angaben.",
    "ziele nennt, was der Workshop klären soll.",
    "agenda ist eine Liste. zeit ist die vorgeschlagene Uhrzeit oder Dauer im Workshop, punkt ist das Thema. Die Zeit ist ein Vorschlag für den Ablauf, kein Termin des Kunden.",
    "themen sind die Punkte, die vertieft werden.",
    "offenePunkte sind Fragen, die im Workshop geklärt werden müssen.",
    "Du erfindest keine Fakten und keine Preise.",
    "Du versendest nichts und sprichst den Kunden nicht an.",
  ].join("\n");
}

export function workshopNutzertext(kontext: string): string {
  return `Bekannte Angaben der Opportunity:\n${kontext.trim() || "keine"}`;
}

function zeilen(werte: string[]): string {
  return werte.map((wert) => wert.trim()).filter(Boolean).join("\n");
}

export function werteWorkshopModell(roh: unknown): WorkshopEntwurf {
  const modell = workshopModellSchema.parse(roh);
  const agenda = modell.agenda
    .map((punkt) => {
      const zeit = punkt.zeit.trim();
      const text = punkt.punkt.trim();
      if (!zeit && !text) return "";
      return zeit && text ? `${zeit}  ${text}` : zeit || text;
    })
    .filter(Boolean);
  return {
    ausgangslage: modell.ausgangslage.trim(),
    ziele: modell.ziele.trim(),
    agenda: agenda.join("\n"),
    themen: zeilen(modell.themen),
    offenePunkte: zeilen(modell.offenePunkte),
  };
}

export function felderAusWorkshop(entwurf: WorkshopEntwurf): Record<string, string> {
  return {
    ausgangslage: entwurf.ausgangslage,
    ziele: entwurf.ziele,
    agenda: entwurf.agenda,
    themen: entwurf.themen,
    "offene-punkte": entwurf.offenePunkte,
  };
}

export function workshopAusFeldern(felder: Record<string, string>): WorkshopEntwurf {
  return {
    ausgangslage: felder.ausgangslage ?? "",
    ziele: felder.ziele ?? "",
    agenda: felder.agenda ?? "",
    themen: felder.themen ?? "",
    offenePunkte: felder["offene-punkte"] ?? "",
  };
}

function alsListe(text: string): string {
  const lines = text
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean);
  if (lines.length === 0) return "—";
  return lines.map((line) => `- ${line}`).join("\n");
}

/** Markdown, aus dem später Folien gebaut werden. */
export function workshopAlsMarkdown(entwurf: WorkshopEntwurf): string {
  return [
    "# Workshop (CTW/CSW)",
    "",
    "## Ausgangslage",
    "",
    entwurf.ausgangslage.trim() || "—",
    "",
    "## Ziele",
    "",
    entwurf.ziele.trim() || "—",
    "",
    "## Agenda",
    "",
    alsListe(entwurf.agenda),
    "",
    "## Themen",
    "",
    alsListe(entwurf.themen),
    "",
    "## Offene Punkte",
    "",
    alsListe(entwurf.offenePunkte),
    "",
  ].join("\n");
}

/** Übernimmt den bearbeiteten Entwurf und setzt Schritt 11 auf erledigt. */
export function uebernehmeWorkshop(
  fall: PresalesFall,
  felder: Record<string, string>,
): PresalesFall {
  const entwurf = workshopAusFeldern(felder);
  return speichereFelder(
    fall,
    "workshop",
    {
      ...standVon(fall, "workshop").felder,
      ...felderAusWorkshop(entwurf),
    },
    true,
  );
}
