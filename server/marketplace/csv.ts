/** CSV mit Anführungszeichen, wenn ein Feld Komma, Quote oder Zeilenumbruch enthält. */
export function toCsv<T extends object>(
  headers: readonly string[],
  rows: readonly T[],
): string {
  const lines = [headers.map(escapeCell).join(",")];
  for (const row of rows) {
    const record = row as Record<string, unknown>;
    lines.push(headers.map((header) => escapeCell(record[header])).join(","));
  }
  return `${lines.join("\n")}\n`;
}

function escapeCell(value: unknown): string {
  if (value === null || value === undefined) return "";
  const text = String(value);
  if (/[",\n\r]/.test(text)) return `"${text.replace(/"/g, '""')}"`;
  return text;
}
