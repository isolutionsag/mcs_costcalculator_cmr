/**
 * Fragenliste des Questionnaires.
 * Platzhalter: zwei Beispielfragen pro Bereich. Die echten Fragen ersetzen diese Liste hier.
 */
export interface QuestionnaireFrage {
  id: string;
  bereich: string;
  text: string;
}

export const QUESTIONNAIRE_HINWEIS =
  "PLATZHALTER, Beispielfragen. Die Fragenliste in questionnaire-fragen.ts ersetzen.";

export const QUESTIONNAIRE_FRAGEN: QuestionnaireFrage[] = [
  {
    id: "org-01",
    bereich: "Organisation",
    text: "Wie heisst das Unternehmen?",
  },
  {
    id: "org-02",
    bereich: "Organisation",
    text: "Wer entscheidet über das Vorhaben?",
  },
  {
    id: "wp-01",
    bereich: "Workplace",
    text: "Wie viele Arbeitsplätze sollen betreut werden?",
  },
  {
    id: "wp-02",
    bereich: "Workplace",
    text: "Welches Problem im Workplace soll gelöst werden?",
  },
  {
    id: "rahmen-01",
    bereich: "Rahmen",
    text: "Welches Budget ist genannt?",
  },
  {
    id: "rahmen-02",
    bereich: "Rahmen",
    text: "Bis wann soll die Lösung stehen?",
  },
  {
    id: "umfeld-01",
    bereich: "Umfeld",
    text: "Welche Dienste oder Lizenzen sind gewünscht?",
  },
  {
    id: "umfeld-02",
    bereich: "Umfeld",
    text: "Ist der Kunde kommerziell oder eine NPO?",
  },
];

export function questionnaireFrageById(
  id: string,
  katalog: QuestionnaireFrage[] = QUESTIONNAIRE_FRAGEN,
): QuestionnaireFrage | undefined {
  return katalog.find((frage) => frage.id === id);
}
