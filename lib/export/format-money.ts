import { formatChf } from "@/lib/format";

/** Nur Betrag mit Apostroph, ohne «CHF »-Präfix (Tabellenzellen). */
export function formatMoneyAmount(value: number): string {
  return formatChf(value).replace(/^CHF\s/, "");
}

export const EXCEL_MONEY_FORMAT = "#'##0.00";
