import type { Calculation } from "@/lib/data/types";
import { buildExportModel } from "./model";
import { buildExportFilename, buildWordFilename } from "./filename";
import { downloadBlob } from "./download";

export type ExportFormat = "docx" | "xlsx" | "pdf";

export interface ExportResult {
  blob: Blob;
  filename: string;
  format: ExportFormat;
  model: ReturnType<typeof buildExportModel>;
}

const LABEL: Record<ExportFormat, string> = {
  docx: "Word",
  xlsx: "Excel",
  pdf: "PDF",
};

export function exportSuccessMessage(format: ExportFormat): string {
  return `Exportiert als ${LABEL[format]}.`;
}

export async function createExport(
  calculation: Calculation,
  format: ExportFormat,
  options?: { date?: Date },
): Promise<ExportResult> {
  const model = buildExportModel(calculation);
  const date = options?.date ?? new Date();
  const filename =
    format === "docx"
      ? buildWordFilename(model.customer, date)
      : buildExportFilename(model.customer, model.projectName, format, date);

  let blob: Blob;
  if (format === "docx") {
    const { buildDocxBlob } = await import("./docx");
    blob = await buildDocxBlob(calculation);
  } else if (format === "xlsx") {
    const { buildXlsxBlob } = await import("./xlsx");
    blob = await buildXlsxBlob(model);
  } else {
    const { buildPdfBlob } = await import("./pdf");
    blob = await buildPdfBlob(model);
  }

  return { blob, filename, format, model };
}

export async function exportAndDownload(
  calculation: Calculation,
  format: ExportFormat,
  options?: { date?: Date },
): Promise<ExportResult> {
  const result = await createExport(calculation, format, options);
  downloadBlob(result.blob, result.filename);
  return result;
}
