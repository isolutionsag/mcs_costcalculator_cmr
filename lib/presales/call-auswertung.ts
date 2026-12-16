import { z } from "zod";
import { belegImTranskript, normalisiere, type FrageAntwort } from "./beleg";
import type { PresalesFall } from "./fall";
import { PRESALES_FRAGEN, frageById, type FrageGruppe } from "./fragen";
import { kontextFuerAgent, speichereFelder, standVon } from "./schritt-stand";

/** Abstand der laufenden Auswertung, solange der Call aufnimmt. */
export const CALL_TAKT_MS = 25_000;

const kriteriumSchema = z.object({
  status: z.enum(["geklaert", "offen"]),
  wert: z.string().nullable(),
});

/** Form, die das Sprachmodell liefern muss. Die Auswertung filtert danach. */
export const callModellSchema = z.object({
  beantwortet: z.array(
    z.object({
      id: z.string(),
      text: z.string(),
      beleg: z.string(),
    }),
  ),
  offen: z.array(z.string()),
  bant: z.object({
    budget: kriteriumSchema,
    authority: kriteriumSchema,
    need: kriteriumSchema,
    timing: kriteriumSchema,
  }),
  zusammenfassung: z.string().nullable(),
  notizen: z.string().nullable(),
  offeneFragenText: z.string().nullable(),
});

export type CallModell = z.infer<typeof callModellSchema>;

export type BantKey = "budget" | "authority" | "need" | "timing";

export interface BantKachel {
  key: BantKey;
  kuerzel: "B" | "A" | "N" | "T";
  label: string;
  status: "geklaert" | "offen";
  wert: string | null;
}

export interface CallAuswertung {
  beantwortet: { id: string; text: string; beleg: string }[];
  offen: { id: string; text: string }[];
  bant: BantKachel[];
  zusammenfassung: string | null;
  notizen: string | null;
  offeneFragenText: string | null;
}

export interface VorschlagFeld {
  id: string;
  label: string;
  gruppe: FrageGruppe | "Notizen";
  wert: string;
}

export interface CallVorschlag {
  felder: VorschlagFeld[];
  zusammenfassung: string;
  offeneFragen: string;
}

const BANT: { key: BantKey; kuerzel: BantKachel["kuerzel"]; label: string; frageId: string }[] = [
  { key: "budget", kuerzel: "B", label: "Budget", frageId: "budget" },
  { key: "authority", kuerzel: "A", label: "Authority", frageId: "authority" },
  { key: "need", kuerzel: "N", label: "Need", frageId: "need" },
  { key: "timing", kuerzel: "T", label: "Timing", frageId: "timing" },
];

const VORSCHLAG_GRUPPEN: FrageGruppe[] = ["BANT", "S10", "S20", "S30"];

export function callFaellig(input: {
  jetzt: number;
  letztePruefung: number | null;
  geaendert: boolean;
  aeusserung: boolean;
}): boolean {
  if (input.aeusserung) return true;
  if (!input.geaendert || input.letztePruefung == null) return false;
  return input.jetzt - input.letztePruefung >= CALL_TAKT_MS;
}

export function callSystemPrompt(abschluss: boolean): string {
  const fragen = PRESALES_FRAGEN.map(
    (frage) => `${frage.id} (${frage.gruppe}): ${frage.text}`,
  ).join("\n");
  return [
    "Du wertest einen Discovery Call aus. Du nutzt nur das Transkript und die bekannten Angaben.",
    "Bekannte Angaben sind schon erfasst. Diese Fragen nimmst du nicht in offen auf und stellst sie nicht erneut.",
    "beantwortet enthält nur Fragen, deren Antwort wörtlich im Transkript steht.",
    "id ist die Fragen-Id. text ist die kurze Antwort. beleg ist ein wörtliches Zitat aus dem Transkript, mindestens ein kurzer Satz.",
    "offen enthält die Ids der Fragen, die noch fehlen und nicht schon bekannt sind.",
    "bant.budget, bant.authority, bant.need und bant.timing haben status geklaert oder offen.",
    "wert ist die erkannte Angabe oder null. status geklaert nur, wenn das Transkript die Angabe enthält.",
    "Die passenden Fragen-Ids sind budget, authority, need und timing.",
    abschluss
      ? "zusammenfassung fasst das Gespräch in wenigen Sätzen zusammen, nur was im Transkript steht. notizen sind Hinweise für den Sales Lead. offeneFragenText listet die noch offenen Punkte."
      : "Setze zusammenfassung, notizen und offeneFragenText auf null. Das Gespräch läuft noch.",
    "Fragen:",
    fragen,
  ].join("\n");
}

export function callNutzertext(transcript: string, bekannt: string): string {
  return [
    `Bekannte Angaben:\n${bekannt.trim() || "keine"}`,
    `Transkript:\n${transcript.trim()}`,
  ].join("\n\n");
}

export function bekannteFuerModell(fall: PresalesFall): string {
  const zeilen = [kontextFuerAgent(fall), "", "Schon beantwortete Fragen:"];
  const bekannt = fall.antworten.filter(
    (antwort) => antwort.status === "beantwortet" && antwort.text?.trim(),
  );
  if (bekannt.length === 0) zeilen.push("keine");
  for (const antwort of bekannt) {
    zeilen.push(`- ${antwort.id}: ${antwort.text?.trim()}`);
  }
  return zeilen.join("\n");
}

function bekannteTexte(antworten: FrageAntwort[]): Map<string, string> {
  const map = new Map<string, string>();
  for (const antwort of antworten) {
    if (antwort.status === "beantwortet" && antwort.text?.trim()) {
      map.set(antwort.id, antwort.text.trim());
    }
  }
  return map;
}

function frageIdVon(roh: string): string | null {
  if (frageById(roh)) return roh;
  const gesucht = normalisiere(roh);
  const treffer = PRESALES_FRAGEN.find(
    (frage) => normalisiere(frage.id) === gesucht || normalisiere(frage.text) === gesucht,
  );
  return treffer?.id ?? null;
}

/** Kürzester Satz im Transkript, der die Angabe enthält. */
export function zitatImTranskript(transcript: string, wert: string): string | null {
  const nadel = normalisiere(wert);
  if (nadel.length < 3) return null;
  const teile = transcript
    .split(/\n+|(?<=[.!?])\s+/)
    .map((teil) => teil.trim())
    .filter(Boolean);
  const treffer = teile.filter(
    (teil) => teil.length >= 12 && normalisiere(teil).includes(nadel),
  );
  if (treffer.length > 0) return treffer.sort((a, b) => a.length - b.length)[0];
  if (belegImTranskript(transcript, wert)) return wert.trim();
  return null;
}

function leereKacheln(gespeichert: Map<string, string>): BantKachel[] {
  return BANT.map((meta) => {
    const wert = gespeichert.get(meta.frageId) ?? null;
    return {
      key: meta.key,
      kuerzel: meta.kuerzel,
      label: meta.label,
      status: wert ? "geklaert" : "offen",
      wert,
    };
  });
}

export function ausgangslage(bekannt: FrageAntwort[]): CallAuswertung {
  const gespeichert = bekannteTexte(bekannt);
  return {
    beantwortet: [],
    offen: PRESALES_FRAGEN.filter((frage) => !gespeichert.has(frage.id)).map((frage) => ({
      id: frage.id,
      text: frage.text,
    })),
    bant: leereKacheln(gespeichert),
    zusammenfassung: null,
    notizen: null,
    offeneFragenText: null,
  };
}

/**
 * Behält nur Antworten mit Beleg im Transkript.
 * Schon gespeicherte Fragen bleiben aussen vor und gelten als geklärt.
 */
export function werteModellAntwort(
  roh: unknown,
  input: { transcript: string; bekannt: FrageAntwort[] },
): CallAuswertung {
  const modell = callModellSchema.parse(roh);
  const gespeichert = bekannteTexte(input.bekannt);
  const beantwortet: CallAuswertung["beantwortet"] = [];
  const gesehen = new Set<string>();

  for (const eintrag of modell.beantwortet) {
    const id = frageIdVon(eintrag.id);
    if (!id || gespeichert.has(id) || gesehen.has(id)) continue;
    const text = eintrag.text.trim();
    const beleg = eintrag.beleg.trim();
    if (!text || !belegImTranskript(input.transcript, beleg)) continue;
    gesehen.add(id);
    beantwortet.push({ id, text, beleg });
  }

  for (const meta of BANT) {
    if (gespeichert.has(meta.frageId) || gesehen.has(meta.frageId)) continue;
    const kriterium = modell.bant[meta.key];
    const wert = kriterium.wert?.trim() ?? "";
    if (kriterium.status !== "geklaert" || !wert) continue;
    const beleg = zitatImTranskript(input.transcript, wert);
    if (!beleg) continue;
    gesehen.add(meta.frageId);
    beantwortet.push({ id: meta.frageId, text: wert, beleg });
  }

  const kacheln = leereKacheln(gespeichert).map((kachel) => {
    if (kachel.wert) return kachel;
    const neu = beantwortet.find((item) => item.id === BANT.find((meta) => meta.key === kachel.key)?.frageId);
    if (!neu) return kachel;
    return { ...kachel, status: "geklaert" as const, wert: neu.text };
  });

  return {
    beantwortet,
    offen: PRESALES_FRAGEN.filter((frage) => !gespeichert.has(frage.id) && !gesehen.has(frage.id)).map(
      (frage) => ({ id: frage.id, text: frage.text }),
    ),
    bant: kacheln,
    zusammenfassung: modell.zusammenfassung?.trim() || null,
    notizen: modell.notizen?.trim() || null,
    offeneFragenText: modell.offeneFragenText?.trim() || null,
  };
}

/** Behält früher belegte Antworten, wenn eine spätere Antwort sie nicht wiederholt. */
export function vereineAuswertung(bisher: CallAuswertung, neu: CallAuswertung): CallAuswertung {
  const map = new Map(bisher.beantwortet.map((item) => [item.id, item]));
  for (const item of neu.beantwortet) map.set(item.id, item);
  const beantwortet = [...map.values()];
  const gesehen = new Set(beantwortet.map((item) => item.id));
  return {
    beantwortet,
    offen: neu.offen.filter((frage) => !gesehen.has(frage.id)),
    bant: neu.bant.map((kachel) => {
      if (kachel.status === "geklaert" && kachel.wert) return kachel;
      const alt = bisher.bant.find((item) => item.key === kachel.key);
      if (alt?.status === "geklaert" && alt.wert) return alt;
      return kachel;
    }),
    zusammenfassung: neu.zusammenfassung ?? bisher.zusammenfassung,
    notizen: neu.notizen ?? bisher.notizen,
    offeneFragenText: neu.offeneFragenText ?? bisher.offeneFragenText,
  };
}

export function vorschlagAusAuswertung(
  auswertung: CallAuswertung,
  bekannt: FrageAntwort[],
  bestehend: { notizen: string; zusammenfassung: string; offeneFragen: string },
): CallVorschlag {
  const neu = new Map(auswertung.beantwortet.map((item) => [item.id, item.text]));
  const gespeichert = bekannteTexte(bekannt);
  const felder: VorschlagFeld[] = [];
  for (const gruppe of VORSCHLAG_GRUPPEN) {
    for (const frage of PRESALES_FRAGEN.filter((item) => item.gruppe === gruppe)) {
      felder.push({
        id: frage.id,
        label: frage.text,
        gruppe,
        wert: neu.get(frage.id) ?? gespeichert.get(frage.id) ?? "",
      });
    }
  }
  for (const eintrag of auswertung.beantwortet) {
    if (felder.some((feld) => feld.id === eintrag.id)) continue;
    const frage = frageById(eintrag.id);
    if (!frage) continue;
    felder.push({
      id: frage.id,
      label: frage.text,
      gruppe: frage.gruppe,
      wert: eintrag.text,
    });
  }
  felder.push({
    id: "notizen",
    label: "Notizen",
    gruppe: "Notizen",
    wert: auswertung.notizen ?? bestehend.notizen,
  });
  const offeneAusListe = auswertung.offen.map((item) => item.text).join("\n");
  return {
    felder,
    zusammenfassung: auswertung.zusammenfassung ?? bestehend.zusammenfassung,
    offeneFragen: auswertung.offeneFragenText ?? (offeneAusListe || bestehend.offeneFragen),
  };
}

function haengeTranskript(bisher: string, neu: string): string {
  const alt = bisher.trim();
  const hinzu = neu.trim();
  if (!hinzu) return bisher;
  if (!alt) return hinzu;
  if (alt.includes(hinzu)) return alt;
  if (hinzu.includes(alt)) return hinzu;
  return `${alt}\n${hinzu}`;
}

/** Schreibt den bestätigten Vorschlag in Schritt 1 und Schritt 2. */
export function uebernehmeCallVorschlag(
  fall: PresalesFall,
  vorschlag: CallVorschlag,
  transcript: string,
): PresalesFall {
  const werte = new Map(vorschlag.felder.map((feld) => [feld.id, feld.wert.trim()]));
  const antworten = fall.antworten.map((antwort) => {
    if (!werte.has(antwort.id)) return antwort;
    const wert = werte.get(antwort.id) ?? "";
    if (!wert) return antwort;
    const beleg =
      antwort.status === "beantwortet" && antwort.text === wert && antwort.beleg
        ? antwort.beleg
        : (zitatImTranskript(transcript, wert) ?? wert);
    return { ...antwort, status: "beantwortet" as const, text: wert, beleg };
  });

  let next: PresalesFall = {
    ...fall,
    antworten,
    zusammenfassung: vorschlag.zusammenfassung.trim() || fall.zusammenfassung,
    transcript: haengeTranskript(fall.transcript, transcript),
  };
  const discoveryFelder = {
    ...standVon(next, "discovery").felder,
    notizen: werte.get("notizen") ?? "",
  };
  next = speichereFelder(next, "discovery", discoveryFelder, true);
  const zusammenfassung = vorschlag.zusammenfassung.trim();
  const offen = vorschlag.offeneFragen.trim();
  next = speichereFelder(
    next,
    "zusammenfassung",
    {
      ...standVon(next, "zusammenfassung").felder,
      zusammenfassung,
      "offene-fragen": offen,
    },
    zusammenfassung.length > 0,
  );
  return next;
}
