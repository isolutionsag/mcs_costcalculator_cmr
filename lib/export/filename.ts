/** Word: MS-Prices-<Kunde>-<JJJJ-MM-TT>.docx */
export function buildWordFilename(customer: string, date = new Date()): string {
  return `MS-Prices-${sanitize(customer)}-${stamp(date)}.docx`;
}

/**
 * Dateiname: Kalkulation_<Kunde>_<Name>_<JJJJ-MM-TT>.<Endung>
 * Umlaute transliteriert, ohne Leerzeichen und Schrägstriche.
 */
export function buildExportFilename(
  customer: string,
  name: string,
  extension: "docx" | "xlsx" | "pdf",
  date = new Date(),
): string {
  return `Kalkulation_${sanitize(customer)}_${sanitize(name)}_${stamp(date)}.${extension}`;
}

function stamp(date: Date): string {
  const yyyy = date.getFullYear();
  const mm = String(date.getMonth() + 1).padStart(2, "0");
  const dd = String(date.getDate()).padStart(2, "0");
  return `${yyyy}-${mm}-${dd}`;
}

function sanitize(value: string): string {
  return transliterate(value.trim())
    .replace(/[/\s]+/g, "_")
    .replace(/[^A-Za-z0-9._-]/g, "")
    .replace(/_+/g, "_")
    .replace(/^_|_$/g, "") || "ohne_Namen";
}

function transliterate(value: string): string {
  return value
    .replace(/ä/g, "ae")
    .replace(/ö/g, "oe")
    .replace(/ü/g, "ue")
    .replace(/Ä/g, "Ae")
    .replace(/Ö/g, "Oe")
    .replace(/Ü/g, "Ue")
    .replace(/ß/g, "ss");
}
