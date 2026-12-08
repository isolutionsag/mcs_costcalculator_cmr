/**
 * Formatiert Beträge als Schweizer CHF-String: CHF 12'480.00
 * null/undefined → «—» (Preis offen).
 */
export function formatChf(value: number | null | undefined): string {
  if (value == null || Number.isNaN(value)) return "—";
  const negative = value < 0;
  const absolute = Math.abs(value);
  const [whole, fraction = "00"] = absolute.toFixed(2).split(".");
  const withApostrophes = whole.replace(/\B(?=(\d{3})+(?!\d))/g, "'");
  return `${negative ? "-" : ""}CHF ${withApostrophes}.${fraction}`;
}
