import JSZip from "jszip";

export const MAX_TRANSCRIPT_BYTES = 2 * 1024 * 1024;

function decodeXml(value: string): string {
  return value
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'");
}

/** Entfernt WEBVTT-Kopf, Cue-Nummern und Zeitstempel. */
export function cleanVttTranscript(raw: string): string {
  const lines = raw.replace(/^\uFEFF/, "").split(/\r?\n/);
  const out: string[] = [];
  let skippedHeader = false;

  for (const line of lines) {
    const trimmed = line.trim();
    if (!skippedHeader) {
      if (
        trimmed === "" ||
        /^WEBVTT/i.test(trimmed) ||
        /^KIND:/i.test(trimmed) ||
        /^LANGUAGE:/i.test(trimmed)
      ) {
        continue;
      }
      skippedHeader = true;
    }
    if (trimmed === "") {
      if (out.length > 0 && out[out.length - 1] !== "") out.push("");
      continue;
    }
    if (/^NOTE\b/i.test(trimmed)) continue;
    if (/^\d+$/.test(trimmed)) continue;
    if (/\d{1,2}:\d{2}(?::\d{2})?[.,]\d{3}\s*-->/.test(trimmed)) continue;
    const withoutTags = trimmed.replace(/<[^>]+>/g, "").trim();
    if (withoutTags) out.push(withoutTags);
  }

  return out.join("\n").replace(/\n{3,}/g, "\n\n").trim();
}

async function readDocx(file: File): Promise<string> {
  const zip = await JSZip.loadAsync(await file.arrayBuffer());
  const xml = await zip.file("word/document.xml")?.async("string");
  if (!xml) throw new Error("docx_empty");
  const text = [...xml.matchAll(/<w:t[^>]*>([^<]*)<\/w:t>/g)]
    .map((match) => decodeXml(match[1]))
    .join(" ")
    .replace(/\s+/g, " ")
    .trim();
  if (!text) throw new Error("docx_empty");
  return text;
}

export async function readTranscriptFile(file: File): Promise<string> {
  if (file.size > MAX_TRANSCRIPT_BYTES) {
    throw new Error("Datei ist grösser als 2 MB.");
  }
  const name = file.name.toLowerCase();
  if (name.endsWith(".vtt")) return cleanVttTranscript(await file.text());
  if (name.endsWith(".txt")) return (await file.text()).trim();
  if (name.endsWith(".docx")) return readDocx(file);
  throw new Error("Nur TXT, VTT oder DOCX.");
}
