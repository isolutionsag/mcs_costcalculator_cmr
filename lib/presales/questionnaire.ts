import { frageById } from "./fragen";
import { offeneFragen, type FrageAntwort } from "./beleg";

export interface QuestionnairePunkt {
  id: string;
  gruppe: string;
  text: string;
}

/** Nur Fragen, die im Call nicht beantwortet wurden. Beantwortete fallen weg. */
export function offeneQuestionnairePunkte(
  antworten: FrageAntwort[],
): QuestionnairePunkt[] {
  return offeneFragen(antworten).flatMap((item) => {
    const frage = frageById(item.id);
    if (!frage) return [];
    return [{ id: frage.id, gruppe: frage.gruppe, text: frage.text }];
  });
}

export function questionnaireAlsText(punkte: QuestionnairePunkt[]): string {
  if (punkte.length === 0) return "Keine offenen Questionnaire-Fragen.\n";
  const lines = ["Questionnaire, noch offen", ""];
  let gruppe = "";
  for (const punkt of punkte) {
    if (punkt.gruppe !== gruppe) {
      gruppe = punkt.gruppe;
      lines.push(gruppe);
    }
    lines.push(`- ${punkt.text}`);
  }
  lines.push("");
  return lines.join("\n");
}
