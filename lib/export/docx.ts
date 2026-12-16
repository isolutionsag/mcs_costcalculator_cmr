import JSZip from "jszip";
import type { Calculation } from "@/lib/data/types";
import { buildWordPrices, type WordPriceBlock, type WordPrices } from "./word-quote";

const TEMPLATE_URL = new URL(
  "../../src/assets/templates/ms-prices-template.docx",
  import.meta.url,
);

function escapeXml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

function setFragmentText(fragment: string, text: string): string {
  const escaped = escapeXml(text);
  const space =
    text.startsWith(" ") || text.endsWith(" ") ? ' xml:space="preserve"' : "";
  let seen = false;
  const cleared = fragment.replace(/<w:proofErr\b[^>]*\/>/g, "");
  const updated = cleared.replace(/<w:t\b[^>]*>[^<]*<\/w:t>/g, () => {
    if (seen) return "";
    seen = true;
    return `<w:t${space}>${escaped}</w:t>`;
  });
  if (!seen) {
    return fragment.replace(
      /<\/w:p>/,
      `<w:r><w:t${space}>${escaped}</w:t></w:r></w:p>`,
    );
  }
  return updated;
}

function paragraphAt(xml: string, token: string): { start: number; end: number } {
  const at = xml.indexOf(token);
  if (at < 0) throw new Error(`Platzhalter ${token} fehlt in der Vorlage.`);
  const start = xml.lastIndexOf("<w:p", at);
  const end = xml.indexOf("</w:p>", at) + "</w:p>".length;
  return { start, end };
}

function setRowTexts(row: string, values: string[]): string {
  let index = 0;
  return row.replace(/<w:tc[\s>][\s\S]*?<\/w:tc>/g, (cell) => {
    const value = values[index] ?? "";
    index += 1;
    return setFragmentText(cell, value);
  });
}

function rowsOf(table: string): string[] {
  return table.match(/<w:tr[\s>][\s\S]*?<\/w:tr>/g) ?? [];
}

/** Musterzeile kopieren, nur die Texte tauschen. Spaltenbreiten bleiben. */
function fillTable(table: string, data: string[][], total: string[]): string {
  const rows = rowsOf(table);
  const header = rows[0];
  const sample = rows[1];
  const totalRow = rows[rows.length - 1];
  if (!header || !sample || !totalRow) {
    throw new Error("Die Vorlage hat keine Musterzeile.");
  }
  const body = data.map((values) => setRowTexts(sample, values)).join("");
  const filledTotal = setRowTexts(totalRow, total);
  let index = 0;
  return table.replace(/<w:tr[\s>][\s\S]*?<\/w:tr>/g, () => {
    index += 1;
    if (index === 1) return header;
    if (index === 2) return body + filledTotal;
    return "";
  });
}

function fillOverview(xml: string, prices: WordPrices): string {
  return xml.replace(/<w:tbl\b[\s\S]*?<\/w:tbl>/, (table) =>
    fillTable(
      table,
      prices.blocks.map((block) => [block.title, block.total]),
      ["Total", prices.total],
    ),
  );
}

function fillLicenses(xml: string, text: string): string {
  const { start, end } = paragraphAt(xml, "{{LICENSES}}");
  return (
    xml.slice(0, start) +
    setFragmentText(xml.slice(start, end), text) +
    xml.slice(end)
  );
}

function fillBlock(heading: string, table: string, block: WordPriceBlock): string {
  const title = setFragmentText(heading, block.title);
  const filled = fillTable(
    table,
    block.lines.map((line) => [
      line.position,
      line.price,
      line.unit,
      line.amount,
      line.year,
    ]),
    ["Total / Year", block.total],
  );
  return title + filled;
}

function fillBlocks(xml: string, blocks: WordPriceBlock[]): string {
  const headingSpan = paragraphAt(xml, "{{BLOCK}}");
  const tableStart = xml.indexOf("<w:tbl", headingSpan.end);
  const tableEnd = xml.indexOf("</w:tbl>", tableStart);
  if (tableStart < 0 || tableEnd < 0) {
    throw new Error("Die Vorlage hat keinen Preisblock.");
  }
  const tableClose = tableEnd + "</w:tbl>".length;
  const heading = xml.slice(headingSpan.start, headingSpan.end);
  const table = xml.slice(tableStart, tableClose);
  const filled = blocks.map((block) => fillBlock(heading, table, block)).join("");
  return xml.slice(0, headingSpan.start) + filled + xml.slice(tableClose);
}

function insertCreatedBy(xml: string, name: string): string {
  const trimmed = name.trim();
  if (!trimmed) return xml;
  const paragraph = `<w:p><w:r><w:t>Erstellt von: ${escapeXml(trimmed)}</w:t></w:r></w:p>`;
  const end = xml.indexOf("</w:p>");
  if (end < 0) return xml;
  const at = end + "</w:p>".length;
  return xml.slice(0, at) + paragraph + xml.slice(at);
}

export function fillTemplate(xml: string, prices: WordPrices): string {
  const withAuthor = insertCreatedBy(xml, prices.createdBy);
  const filled = fillBlocks(
    fillLicenses(fillOverview(withAuthor, prices), prices.licenses),
    prices.blocks,
  );
  if (filled.includes("{{")) {
    throw new Error("Im Word-Dokument sind noch Platzhalter.");
  }
  return filled;
}

async function loadTemplate(): Promise<Uint8Array> {
  if (TEMPLATE_URL.protocol === "file:") {
    const { readFile } = await import(/* @vite-ignore */ "node:fs/promises");
    return new Uint8Array(await readFile(TEMPLATE_URL));
  }
  const response = await fetch(TEMPLATE_URL);
  if (!response.ok) {
    throw new Error("Die Word-Vorlage konnte nicht geladen werden.");
  }
  return new Uint8Array(await response.arrayBuffer());
}

export async function buildDocxBlob(calculation: Calculation): Promise<Blob> {
  const zip = await JSZip.loadAsync(await loadTemplate());
  const entry = zip.file("word/document.xml");
  if (!entry) throw new Error("Die Word-Vorlage enthält kein Dokument.");
  const xml = await entry.async("string");
  zip.file("word/document.xml", fillTemplate(xml, buildWordPrices(calculation)));
  return zip.generateAsync({ type: "blob" });
}
