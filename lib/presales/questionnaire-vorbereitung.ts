import { z } from "zod";
import type { PresalesFall } from "./fall";
import {
  QUESTIONNAIRE_FRAGEN,
  type QuestionnaireFrage,
} from "./questionnaire-fragen";
import { speichereFelder, standVon } from "./schritt-stand";

export const FRAGE_ZUSTAENDE = ["vorausgefuellt", "offen", "nicht-relevant"] as const;

export type FrageZustand = (typeof FRAGE_ZUSTAENDE)[number];

export const HERKUNFT_CALL = "aus Call übernommen";

const eintragSchema = z.object({
  id: z.string(),
  zustand: z.string(),
  antwort: z.string(),
  formulierung: z.string(),
});

/** Struktur vom Modell. Die Fragenliste bleibt die Datei im Repository. */
export const questionnaireModellSchema = z.object({
  fragen: z.array(eintragSchema),
});

export type QuestionnaireModell = z.infer<typeof questionnaireModellSchema>;

export interface QuestionnaireZeile {
  id: string;
  bereich: string;
  frage: string;
  formulierung: string;
  zustand: FrageZustand;
  antwort: string;
  herkunft: string;
}

const zeileSchema = z.object({
  id: z.string(),
  bereich: z.string(),
  frage: z.string(),
  formulierung: z.string(),
  zustand: z.enum(FRAGE_ZUSTAENDE),
  antwort: z.string(),
  herkunft: z.string(),
});

export function zustandLabel(zustand: FrageZustand): string {
  if (zustand === "vorausgefuellt") return "Vorausgefüllt";
  if (zustand === "nicht-relevant") return "Nicht relevant";
  return "Offen";
}

export function questionnaireSystemPrompt(katalog: QuestionnaireFrage[]): string {
  const fragen = katalog
    .map((frage) => `${frage.id} | ${frage.bereich} | ${frage.text}`)
    .join("\n");
  return [
    "Du bereitest ein Questionnaire für eine Opportunity vor.",
    "Du gehst jede Frage der Liste durch und entscheidest nur anhand der bekannten Angaben.",
    "zustand ist vorausgefuellt, wenn die Angaben die Frage schon beantworten. antwort ist dann diese Angabe, in den Worten aus den Angaben, ohne Ergänzung.",
    "zustand ist nicht-relevant, wenn die Angaben zeigen, dass die Frage für diesen Kunden nicht gilt. Im Zweifel offen.",
    "zustand ist offen, wenn der Kunde die Frage noch beantworten muss. antwort bleibt leer.",
    "Bei offenen Fragen darfst du formulierung auf die Situation des Kunden präzisieren. Die Bedeutung der Frage bleibt dieselbe.",
    "Bei vorausgefuellt und nicht-relevant setzt du formulierung auf den Originaltext der Frage.",
    "Jede id der Liste kommt genau einmal vor. Du erfindest keine Fragen und keine Antworten.",
    "Du versendest nichts und sprichst den Kunden nicht an.",
    "Fragen:",
    fragen,
  ].join("\n");
}

export function questionnaireNutzertext(kontext: string): string {
  return `Bekannte Angaben der Opportunity:\n${kontext.trim() || "keine"}`;
}

export function zustandAusText(value: string): FrageZustand {
  const norm = value.trim().toLowerCase();
  if (norm === "vorausgefuellt" || norm === "vorausgefüllt" || norm === "vorausgefueellt") {
    return "vorausgefuellt";
  }
  if (
    norm === "nicht-relevant" ||
    norm === "nicht relevant" ||
    norm === "irrelevant"
  ) {
    return "nicht-relevant";
  }
  return "offen";
}

function norm(value: string): string {
  return value.toLowerCase().replace(/['’]/g, "'").replace(/\s+/g, " ").trim();
}

/** Eine vorausgefüllte Antwort muss in den bekannten Angaben vorkommen. */
export function antwortImKontext(antwort: string, kontext: string): boolean {
  const a = norm(antwort);
  const k = norm(kontext);
  if (!a || !k) return false;
  if (a.length >= 8 && k.includes(a)) return true;
  const zahlen = a.match(/\d[\d'.]*\d|\d+/g) ?? [];
  if (zahlen.some((zahl) => k.includes(zahl))) return true;
  const tokens = a.split(/[^a-z0-9äöü']+/i).filter((token) => token.length >= 4);
  if (tokens.length === 0) return false;
  const treffer = tokens.filter((token) => k.includes(token));
  return treffer.length >= Math.min(2, tokens.length);
}

function offen(frage: QuestionnaireFrage, formulierung = ""): QuestionnaireZeile {
  return {
    id: frage.id,
    bereich: frage.bereich,
    frage: frage.text,
    formulierung: formulierung.trim() || frage.text,
    zustand: "offen",
    antwort: "",
    herkunft: "",
  };
}

/**
 * Ordnet die Modellantwort auf die Fragenliste.
 * Fehlende Fragen werden offen. Vorausgefüllt ohne belegte Antwort wird offen.
 */
export function werteQuestionnaireModell(
  roh: unknown,
  katalog: QuestionnaireFrage[] = QUESTIONNAIRE_FRAGEN,
  kontext?: string,
): QuestionnaireZeile[] {
  const modell = questionnaireModellSchema.parse(roh);
  const nachId = new Map(modell.fragen.map((eintrag) => [eintrag.id, eintrag]));
  return katalog.map((frage) => {
    const eintrag = nachId.get(frage.id);
    if (!eintrag) return offen(frage);
    const zustand = zustandAusText(eintrag.zustand);
    const antwort = (eintrag.antwort ?? "").trim();
    if (zustand === "nicht-relevant") {
      return {
        id: frage.id,
        bereich: frage.bereich,
        frage: frage.text,
        formulierung: frage.text,
        zustand,
        antwort: "",
        herkunft: "",
      };
    }
    if (zustand === "vorausgefuellt" && antwort) {
      if (kontext != null && !antwortImKontext(antwort, kontext)) return offen(frage);
      return {
        id: frage.id,
        bereich: frage.bereich,
        frage: frage.text,
        formulierung: frage.text,
        zustand,
        antwort,
        herkunft: HERKUNFT_CALL,
      };
    }
    return offen(frage, eintrag.formulierung ?? "");
  });
}

export function uebersichtAusZeilen(zeilen: QuestionnaireZeile[]): string {
  const lines = ["Questionnaire", ""];
  let bereich = "";
  for (const zeile of zeilen) {
    if (zeile.bereich !== bereich) {
      bereich = zeile.bereich;
      lines.push(bereich);
    }
    const marke =
      zeile.zustand === "vorausgefuellt"
        ? `${zustandLabel(zeile.zustand)}, ${HERKUNFT_CALL}`
        : zustandLabel(zeile.zustand);
    lines.push(`- ${zeile.formulierung || zeile.frage} [${marke}]`);
    if (zeile.antwort.trim()) lines.push(`  Antwort: ${zeile.antwort.trim()}`);
  }
  lines.push("");
  return lines.join("\n");
}

/** Leere Vorausfüllung wird offen. Die Herkunft setzt nur der gespeicherte Zustand. */
export function normalisiereZeilen(zeilen: QuestionnaireZeile[]): QuestionnaireZeile[] {
  return zeilen.map((zeile) => {
    const formulierung = zeile.formulierung.trim() || zeile.frage;
    if (zeile.zustand === "vorausgefuellt" && zeile.antwort.trim()) {
      return {
        ...zeile,
        formulierung,
        antwort: zeile.antwort.trim(),
        herkunft: HERKUNFT_CALL,
      };
    }
    if (zeile.zustand === "nicht-relevant") {
      return { ...zeile, formulierung, zustand: "nicht-relevant", antwort: "", herkunft: "" };
    }
    return { ...zeile, formulierung, zustand: "offen", antwort: "", herkunft: "" };
  });
}

export function felderAusQuestionnaire(zeilen: QuestionnaireZeile[]): Record<string, string> {
  const rein = normalisiereZeilen(zeilen);
  return {
    vorschau: JSON.stringify(rein),
    uebersicht: uebersichtAusZeilen(rein),
  };
}

export function zeilenAusFeldern(felder: Record<string, string> | undefined): QuestionnaireZeile[] | null {
  const raw = felder?.vorschau?.trim();
  if (!raw) return null;
  try {
    const parsed = z.array(zeileSchema).safeParse(JSON.parse(raw));
    return parsed.success ? parsed.data : null;
  } catch {
    return null;
  }
}

/** Übernimmt die bearbeitete Vorschau und setzt Schritt 10 auf erledigt. */
export function uebernehmeQuestionnaire(
  fall: PresalesFall,
  felder: Record<string, string>,
): PresalesFall {
  const zeilen = zeilenAusFeldern(felder);
  const gespeichert = zeilen ? felderAusQuestionnaire(zeilen) : felder;
  return speichereFelder(
    fall,
    "questionnaire",
    {
      ...standVon(fall, "questionnaire").felder,
      ...gespeichert,
    },
    true,
  );
}

export async function questionnaireXlsxBlob(zeilen: QuestionnaireZeile[]): Promise<Blob> {
  const rein = normalisiereZeilen(zeilen);
  const ExcelJS = (await import("exceljs")).default;
  const workbook = new ExcelJS.Workbook();
  workbook.creator = "isolutions Presales";
  const sheet = workbook.addWorksheet("Questionnaire");
  sheet.getColumn(1).width = 22;
  sheet.getColumn(2).width = 54;
  sheet.getColumn(3).width = 54;
  sheet.getColumn(4).width = 20;
  sheet.getColumn(5).width = 42;
  sheet.getColumn(6).width = 24;

  sheet.getCell(1, 1).value = "Questionnaire";
  sheet.getCell(1, 1).font = { bold: true };
  const header = ["Bereich", "Frage", "Formulierung", "Zustand", "Antwort", "Herkunft"];
  header.forEach((titel, index) => {
    const cell = sheet.getCell(3, index + 1);
    cell.value = titel;
    cell.font = { bold: true };
  });

  let row = 4;
  for (const zeile of rein) {
    const werte = [
      zeile.bereich,
      zeile.frage,
      zeile.formulierung || zeile.frage,
      zustandLabel(zeile.zustand),
      zeile.antwort,
      zeile.herkunft,
    ];
    werte.forEach((wert, index) => {
      sheet.getCell(row, index + 1).value = wert;
    });
    row += 1;
  }

  const buffer = await workbook.xlsx.writeBuffer();
  return new Blob([buffer], {
    type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  });
}
