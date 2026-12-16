import { z } from "zod";
import type { PresalesFall } from "./fall";
import { speichereFelder, standVon } from "./schritt-stand";

export const zusammenfassungModellSchema = z.object({
  zusammenfassung: z.string(),
  offeneFragen: z.string(),
});

export type ZusammenfassungModell = z.infer<typeof zusammenfassungModellSchema>;

export function zusammenfassungSystemPrompt(): string {
  return [
    "Du ergänzt die Zusammenfassung einer Opportunity um neue Notizen aus Follow-up oder Envisioning.",
    "Du behältst, was schon bekannt ist, und fügst nur hinzu, was in den neuen Notizen steht.",
    "Du erfindest keine Fakten und keine Preise.",
    "zusammenfassung ist der neue Gesamttext. offeneFragen nennt, was noch offen ist.",
    "Du versendest nichts.",
  ].join("\n");
}

export function zusammenfassungNutzertext(input: {
  kontext: string;
  bestehend: string;
  zusatz: string;
  quelle: string;
}): string {
  return [
    `Quelle: ${input.quelle}`,
    `Bisherige Zusammenfassung:\n${input.bestehend.trim() || "keine"}`,
    `Neue Notizen:\n${input.zusatz.trim() || "keine"}`,
    `Bekannte Angaben:\n${input.kontext.trim() || "keine"}`,
  ].join("\n\n");
}

export function werteZusammenfassungModell(roh: unknown): ZusammenfassungModell {
  const modell = zusammenfassungModellSchema.parse(roh);
  return {
    zusammenfassung: modell.zusammenfassung.trim(),
    offeneFragen: modell.offeneFragen.trim(),
  };
}

/** Schreibt den bestätigten Text in Schritt 2. Erledigt nur mit Zusammenfassung. */
export function uebernehmeZusammenfassung(
  fall: PresalesFall,
  vorschlag: ZusammenfassungModell,
): PresalesFall {
  const zusammenfassung = vorschlag.zusammenfassung.trim();
  const next: PresalesFall = {
    ...fall,
    zusammenfassung: zusammenfassung || fall.zusammenfassung,
  };
  return speichereFelder(
    next,
    "zusammenfassung",
    {
      ...standVon(next, "zusammenfassung").felder,
      zusammenfassung,
      "offene-fragen": vorschlag.offeneFragen.trim(),
    },
    zusammenfassung.length > 0,
  );
}
