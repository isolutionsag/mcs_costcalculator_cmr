/**
 * Fragen aus der bestehenden Opportunity-Vorlage.
 * S10, S20 und S30 entsprechen den CRM-Feldern is_s10_*, is_s20_*, is_s30_*.
 */
export type FrageGruppe =
  | "Firma und Personen"
  | "BANT"
  | "S10"
  | "S20"
  | "S30";

export interface PresalesFrage {
  id: string;
  gruppe: FrageGruppe;
  text: string;
  /** String-Feld auf opportunity, höchstens 100 Zeichen. */
  crmFeld?: string;
}

export const PRESALES_FRAGEN: PresalesFrage[] = [
  { id: "firma", gruppe: "Firma und Personen", text: "Wie heisst die Firma?" },
  {
    id: "personen",
    gruppe: "Firma und Personen",
    text: "Wer ist im Gespräch, und welche Rolle hat die Person?",
  },
  {
    id: "anzahl-user",
    gruppe: "Firma und Personen",
    text: "Wie viele User sollen betreut werden?",
  },
  {
    id: "dienste",
    gruppe: "Firma und Personen",
    text: "Welche Dienste oder Lizenzen sind gewünscht?",
  },
  {
    id: "kundentyp",
    gruppe: "Firma und Personen",
    text: "Ist der Kunde kommerziell oder NPO?",
  },
  { id: "budget", gruppe: "BANT", text: "Budget: ist Budget da, und in welcher Grössenordnung?" },
  { id: "authority", gruppe: "BANT", text: "Authority: wer entscheidet?" },
  { id: "need", gruppe: "BANT", text: "Need: welches Problem soll gelöst werden?" },
  { id: "timing", gruppe: "BANT", text: "Timing: bis wann soll es stehen?" },
  { id: "is_s10_01", gruppe: "S10", text: "Kundenbedürfnis", crmFeld: "is_s10_01" },
  { id: "is_s10_02", gruppe: "S10", text: "Sponsor", crmFeld: "is_s10_02" },
  { id: "is_s10_03", gruppe: "S10", text: "Wie verdient der Kunde Geld?", crmFeld: "is_s10_03" },
  {
    id: "is_s10_04",
    gruppe: "S10",
    text: "Wie ist der Kunde auf isolutions aufmerksam geworden?",
    crmFeld: "is_s10_04",
  },
  { id: "is_s10_05", gruppe: "S10", text: "Mitbewerber", crmFeld: "is_s10_05" },
  {
    id: "is_s10_06",
    gruppe: "S10",
    text: "Ist die Microsoft-Plattform gesetzt? Welche anderen Produkte?",
    crmFeld: "is_s10_06",
  },
  {
    id: "is_s20_01",
    gruppe: "S20",
    text: "Existierender Partner (IT, Sourcing)",
    crmFeld: "is_s20_01",
  },
  {
    id: "is_s20_02",
    gruppe: "S20",
    text: "Ansprechpartner oder Sponsor (Xing, LinkedIn)",
    crmFeld: "is_s20_02",
  },
  { id: "is_s20_03", gruppe: "S20", text: "Budget und der Weg dazu", crmFeld: "is_s20_03" },
  { id: "is_s20_04", gruppe: "S20", text: "Bestätigt der Kunde den Pain?", crmFeld: "is_s20_04" },
  {
    id: "is_s20_05",
    gruppe: "S20",
    text: "Evaluations- und Entscheidungsplan",
    crmFeld: "is_s20_05",
  },
  {
    id: "is_s30_01",
    gruppe: "S30",
    text: "Kundenanforderungen schriftlich",
    crmFeld: "is_s30_01",
  },
  { id: "is_s30_02", gruppe: "S30", text: "Projektstart oder Go-live", crmFeld: "is_s30_02" },
  { id: "is_s30_03", gruppe: "S30", text: "Kaufentscheidende Faktoren für den Kunden", crmFeld: "is_s30_03" },
  { id: "is_s30_04", gruppe: "S30", text: "GL-Sponsor", crmFeld: "is_s30_04" },
  { id: "is_s30_05", gruppe: "S30", text: "USPs von isolutions", crmFeld: "is_s30_05" },
  { id: "is_s30_06", gruppe: "S30", text: "Referenzen als USP", crmFeld: "is_s30_06" },
  { id: "is_s30_07", gruppe: "S30", text: "Entscheidungsweg", crmFeld: "is_s30_07" },
  { id: "is_s30_08", gruppe: "S30", text: "Wirtschaftlichkeit", crmFeld: "is_s30_08" },
  {
    id: "is_s30_09",
    gruppe: "S30",
    text: "Aktueller Partner, und warum ein Wechsel?",
    crmFeld: "is_s30_09",
  },
  { id: "is_s30_10", gruppe: "S30", text: "Mitbewerber in der Evaluation", crmFeld: "is_s30_10" },
];

export function frageById(id: string): PresalesFrage | undefined {
  return PRESALES_FRAGEN.find((frage) => frage.id === id);
}
