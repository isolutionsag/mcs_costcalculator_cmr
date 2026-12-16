import { z } from "zod";
import { formatChf } from "@/lib/format";
import type { PresalesFall } from "./fall";
import {
  PLATZHALTER_HINWEIS,
  leistungsartById,
  type Leistungsart,
} from "./preisbasis";
import { speichereFelder, standVon } from "./schritt-stand";

const leistungsSchema = z.object({
  artId: z.string(),
  basis: z.enum(["tagessatz", "richtwert"]),
  tageVon: z.number().nullable(),
  tageBis: z.number().nullable(),
  umfang: z.string(),
});

/** Struktur vom Modell. Beträge stehen hier nicht. */
export const richtpreisModellSchema = z.object({
  ausgangslage: z.string(),
  leistungen: z.array(leistungsSchema),
  annahmen: z.array(z.string()),
  offenePunkte: z.array(z.string()),
});

export type RichtpreisModell = z.infer<typeof richtpreisModellSchema>;

export interface PreisPosition {
  artId: string;
  name: string;
  umfang: string;
  basis: "tagessatz" | "richtwert";
  tageVon: number | null;
  tageBis: number | null;
  satz: number | null;
  betragVon: number | null;
  betragBis: number | null;
  offen: string | null;
}

export interface RichtpreisEntwurf {
  ausgangslage: string;
  leistungsumfang: string;
  richtpreis: string;
  annahmen: string;
  offenePunkte: string;
  dokument: string;
}

export function richtpreisSystemPrompt(leistungsarten: Leistungsart[]): string {
  const arten = leistungsarten
    .map((art) => `${art.id}: ${art.name}`)
    .join("\n");
  return [
    "Du gliederst ein Richtpreis-Angebot aus den bekannten Angaben der Opportunity.",
    "Du schreibst keine Preise, keine Tagessätze und keine Frankenbeträge. Die Rechnung macht das Programm.",
    "ausgangslage ist die Lage des Kunden in seinen Worten, nur aus den Angaben.",
    "leistungen nennt den Umfang. artId stammt aus der Liste. basis ist tagessatz oder richtwert.",
    "tageVon und tageBis setzt du nur bei basis tagessatz und nur, wenn der Aufwand in den Angaben steht. Sonst null.",
    "Bei basis richtwert bleiben die Tage null.",
    "Fehlt eine Angabe, nimmst du sie in offenePunkte auf und lässt die Tage null.",
    "annahmen sind die Voraussetzungen, ohne Beträge.",
    "Du versendest nichts und sprichst den Kunden nicht an.",
    "Leistungsarten:",
    arten,
  ].join("\n");
}

export function richtpreisNutzertext(kontext: string): string {
  return `Bekannte Angaben der Opportunity:\n${kontext.trim() || "keine"}`;
}

function tage(value: number | null): number | null {
  if (value == null || !Number.isFinite(value) || value <= 0) return null;
  return value;
}

function spanne(von: number | null, bis: number | null): { von: number | null; bis: number | null } {
  if (von == null && bis == null) return { von: null, bis: null };
  if (von == null) return { von: bis, bis };
  if (bis == null) return { von, bis: von };
  return von <= bis ? { von, bis } : { von: bis, bis: von };
}

/** Rechnet nur mit der Preisbasis. Fehlende Werte werden offene Punkte, ohne Betrag. */
export function rechneRichtpreis(
  zeilen: Array<{
    artId: string;
    basis: "tagessatz" | "richtwert";
    tageVon: number | null;
    tageBis: number | null;
    umfang?: string;
  }>,
  basisListe: Leistungsart[],
): PreisPosition[] {
  return zeilen.map((zeile) => {
    const art = leistungsartById(zeile.artId, basisListe);
    const umfang = zeile.umfang?.trim() ?? "";
    if (!art) {
      return {
        artId: zeile.artId,
        name: zeile.artId || "Unbekannt",
        umfang,
        basis: zeile.basis,
        tageVon: null,
        tageBis: null,
        satz: null,
        betragVon: null,
        betragBis: null,
        offen: `Unbekannte Leistungsart «${zeile.artId || "leer"}». Keine Zahl.`,
      };
    }
    const angabe = zeile.basis === "richtwert" ? art.richtwert : art.tagessatz;
    if (angabe.betrag == null) {
      return {
        artId: art.id,
        name: art.name,
        umfang,
        basis: zeile.basis,
        tageVon: null,
        tageBis: null,
        satz: null,
        betragVon: null,
        betragBis: null,
        offen: `${art.name}: ${zeile.basis === "richtwert" ? "Richtwert" : "Tagessatz"} fehlt (${angabe.hinweis}). Keine Zahl.`,
      };
    }
    if (zeile.basis === "richtwert") {
      return {
        artId: art.id,
        name: art.name,
        umfang,
        basis: zeile.basis,
        tageVon: null,
        tageBis: null,
        satz: angabe.betrag,
        betragVon: angabe.betrag,
        betragBis: angabe.betrag,
        offen: null,
      };
    }
    const dauer = spanne(tage(zeile.tageVon), tage(zeile.tageBis));
    if (dauer.von == null || dauer.bis == null) {
      return {
        artId: art.id,
        name: art.name,
        umfang,
        basis: zeile.basis,
        tageVon: null,
        tageBis: null,
        satz: angabe.betrag,
        betragVon: null,
        betragBis: null,
        offen: `${art.name}: Aufwand in Tagen fehlt. Keine Zahl.`,
      };
    }
    return {
      artId: art.id,
      name: art.name,
      umfang,
      basis: zeile.basis,
      tageVon: dauer.von,
      tageBis: dauer.bis,
      satz: angabe.betrag,
      betragVon: dauer.von * angabe.betrag,
      betragBis: dauer.bis * angabe.betrag,
      offen: null,
    };
  });
}

export function richtpreisText(positionen: PreisPosition[]): string {
  if (positionen.length === 0) return "Keine Zahl.";
  if (positionen.some((item) => item.betragVon == null || item.betragBis == null)) {
    return "Keine Zahl.";
  }
  const von = positionen.reduce((sum, item) => sum + (item.betragVon ?? 0), 0);
  const bis = positionen.reduce((sum, item) => sum + (item.betragBis ?? 0), 0);
  if (von === bis) return formatChf(von);
  return `${formatChf(Math.min(von, bis))}–${formatChf(Math.max(von, bis))}`;
}

function tageText(position: PreisPosition): string {
  if (position.tageVon == null || position.tageBis == null || position.satz == null) return "";
  const tage =
    position.tageVon === position.tageBis
      ? `${position.tageVon} Tag${position.tageVon === 1 ? "" : "e"}`
      : `${position.tageVon}–${position.tageBis} Tage`;
  const betrag =
    position.betragVon === position.betragBis
      ? formatChf(position.betragVon)
      : `${formatChf(position.betragVon)}–${formatChf(position.betragBis)}`;
  return `${tage} × ${formatChf(position.satz)} = ${betrag}`;
}

function umfangText(positionen: PreisPosition[]): string {
  if (positionen.length === 0) return "";
  return positionen
    .map((position) => {
      const kopf = position.umfang ? `${position.name}: ${position.umfang}` : position.name;
      const rechner = position.offen ?? tageText(position);
      return [kopf, rechner].filter(Boolean).join("\n");
    })
    .join("\n\n");
}

function ohneLeer(werte: string[]): string[] {
  return werte.map((wert) => wert.trim()).filter(Boolean);
}

/** Beträge aus dem Modelltext entfernen. Die Zahlen kommen nur aus der Preisbasis. */
function ohneBetraege(text: string): string {
  return text
    .replace(/\bCHF\s*[\d'’.]+(?:[.,]\d+)?/gi, "")
    .replace(/\b[\d'’.]+\s*Franken\b/gi, "")
    .replace(/\s{2,}/g, " ")
    .replace(/\s+([,.;])/g, "$1")
    .trim();
}

export function entwurfAusModell(
  roh: unknown,
  basisListe: Leistungsart[],
): RichtpreisEntwurf {
  const modell = richtpreisModellSchema.parse(roh);
  const leistungen = modell.leistungen.map((zeile) => ({
    ...zeile,
    umfang: ohneBetraege(zeile.umfang),
  }));
  const positionen = rechneRichtpreis(leistungen, basisListe);
  const ausRechnung = positionen.flatMap((position) => (position.offen ? [position.offen] : []));
  if (positionen.length === 0) {
    ausRechnung.push(`Leistungsumfang fehlt. ${PLATZHALTER_HINWEIS} Keine Zahl.`);
  }
  const offene = [...ohneLeer(modell.offenePunkte.map(ohneBetraege)), ...ausRechnung];
  const annahmen = ohneLeer(modell.annahmen.map(ohneBetraege));
  const entwurf: RichtpreisEntwurf = {
    ausgangslage: ohneBetraege(modell.ausgangslage),
    leistungsumfang: umfangText(positionen),
    richtpreis: richtpreisText(positionen),
    annahmen: annahmen.join("\n"),
    offenePunkte: offene.join("\n"),
    dokument: "",
  };
  entwurf.dokument = dokumentAusEntwurf(entwurf);
  return entwurf;
}

function dokumentAusEntwurf(entwurf: RichtpreisEntwurf): string {
  return [
    "Ausgangslage",
    entwurf.ausgangslage || "—",
    "",
    "Leistungsumfang",
    entwurf.leistungsumfang || "—",
    "",
    "Richtpreis",
    entwurf.richtpreis,
    "",
    "Annahmen",
    entwurf.annahmen || "—",
    "",
    "Offene Punkte",
    entwurf.offenePunkte || "—",
  ].join("\n");
}

export function felderAusEntwurf(entwurf: RichtpreisEntwurf): Record<string, string> {
  return {
    ausgangslage: entwurf.ausgangslage,
    leistungsumfang: entwurf.leistungsumfang,
    richtpreis: entwurf.richtpreis,
    annahmen: entwurf.annahmen,
    "offene-punkte": entwurf.offenePunkte,
    dokument: entwurf.dokument,
  };
}

/** Übernimmt den bearbeiteten Entwurf und setzt Schritt 8 auf erledigt. */
export function uebernehmeRichtpreisEntwurf(
  fall: PresalesFall,
  felder: Record<string, string>,
): PresalesFall {
  const bisher = standVon(fall, "richtpreis").felder;
  return speichereFelder(
    fall,
    "richtpreis",
    {
      ...bisher,
      ausgangslage: felder.ausgangslage ?? "",
      leistungsumfang: felder.leistungsumfang ?? "",
      richtpreis: felder.richtpreis ?? "",
      annahmen: felder.annahmen ?? "",
      "offene-punkte": felder["offene-punkte"] ?? "",
      dokument: felder.dokument ?? "",
    },
    true,
  );
}
