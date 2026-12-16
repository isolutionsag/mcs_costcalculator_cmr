import { z } from "zod";
import { PRESALES_FRAGEN } from "./fragen";

export const discoveryVorschlagSchema = z.object({
  zusammenfassung: z.string().nullable(),
  antworten: z.array(
    z.object({
      id: z.string(),
      text: z.string(),
      beleg: z.string(),
    }),
  ),
});

export type DiscoveryVorschlag = z.infer<typeof discoveryVorschlagSchema>;

export function discoverySystemPrompt(abschluss: boolean): string {
  const fragen = PRESALES_FRAGEN.map((frage) => `${frage.id}: ${frage.text}`).join(
    "\n",
  );
  return [
    "Du hörst ein Presales-Gespräch mit und füllst nur Fragen, die im Transkript beantwortet sind.",
    "Für jede Antwort ist beleg ein wörtliches, zusammenhängendes Zitat aus dem Transkript, mindestens ein kurzer Satz.",
    "Steht die Antwort nicht im Transkript, lässt du die Frage weg. Du rätst nicht und du glättest das Zitat nicht.",
    "text ist die kurze Antwort in eigenen Worten. beleg bleibt wörtlich.",
    abschluss
      ? "Fasse das Gespräch in zusammenfassung in wenigen Sätzen zusammen. Nur, was im Transkript steht."
      : "Setze zusammenfassung auf null. Das Gespräch läuft noch.",
    "Fragen:",
    fragen,
  ].join("\n");
}
