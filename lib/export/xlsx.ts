import ExcelJS from "exceljs";
import type { ExportModel } from "./model";
import { EXCEL_MONEY_FORMAT } from "./format-money";

export async function buildXlsxBlob(model: ExportModel): Promise<Blob> {
  const workbook = new ExcelJS.Workbook();
  workbook.creator = "MCS Cost Calculator";
  workbook.calcProperties.fullCalcOnLoad = true;

  const summary = workbook.addWorksheet("Zusammenfassung");
  buildSummarySheet(summary, model);

  const positions = workbook.addWorksheet("Positionen");
  buildPositionsSheet(positions, model);

  const buffer = await workbook.xlsx.writeBuffer();
  return new Blob([buffer], {
    type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  });
}

function buildSummarySheet(
  sheet: ExcelJS.Worksheet,
  model: ExportModel,
): void {
  sheet.getColumn(1).width = 36;
  sheet.getColumn(2).width = 18;
  sheet.getColumn(3).width = 12;
  sheet.getColumn(4).width = 14;
  sheet.getColumn(5).width = 12;
  sheet.getColumn(6).width = 14;

  let row = 1;
  const writeMeta = (label: string, value: string) => {
    sheet.getCell(row, 1).value = label;
    sheet.getCell(row, 1).font = { bold: true };
    sheet.getCell(row, 2).value = value;
    row += 1;
  };

  writeMeta("Kunde", model.customer);
  writeMeta("Projekt", model.projectName);
  writeMeta("Ansprechpartner", model.contactPerson || "—");
  writeMeta("Organisation", model.organizationLabel);
  writeMeta("Erstellt von", model.createdBy);
  writeMeta("Datum", model.createdAtLabel);
  row += 1;

  const subtotalCells: string[] = [];

  for (const section of model.sections) {
    sheet.getCell(row, 1).value = section.title;
    sheet.getCell(row, 1).font = { bold: true, size: 13 };
    row += 1;

    const headerRow = row;
    const headers = [
      "Name",
      "Einheit",
      "Anzahl",
      "Einzelpreis",
      "Rabatt %",
      "Total",
    ];
    headers.forEach((h, i) => {
      const cell = sheet.getCell(headerRow, i + 1);
      cell.value = h;
      cell.font = { bold: true };
      cell.border = { bottom: { style: "thin", color: { argb: "FFE3E9EE" } } };
    });
    row += 1;

    const firstData = row;
    for (const line of section.lines) {
      sheet.getCell(row, 1).value = line.name;
      sheet.getCell(row, 2).value = line.unitLabel;
      sheet.getCell(row, 3).value = line.quantity;
      sheet.getCell(row, 4).value = line.unitPrice;
      sheet.getCell(row, 4).numFmt = EXCEL_MONEY_FORMAT;
      sheet.getCell(row, 5).value = line.discountPercent ?? 0;
      sheet.getCell(row, 6).value = {
        formula: `C${row}*D${row}*(1-E${row}/100)`,
        result: line.total,
      };
      sheet.getCell(row, 6).numFmt = EXCEL_MONEY_FORMAT;
      row += 1;
    }
    const lastData = row - 1;
    sheet.getCell(row, 1).value = "Zwischentotal";
    sheet.getCell(row, 1).font = { bold: true };
    if (lastData >= firstData) {
      const addr = `F${firstData}:F${lastData}`;
      sheet.getCell(row, 6).value = {
        formula: `SUM(${addr})`,
        result: section.subtotal,
      };
      subtotalCells.push(`F${row}`);
    } else {
      sheet.getCell(row, 6).value = 0;
    }
    sheet.getCell(row, 6).numFmt = EXCEL_MONEY_FORMAT;
    sheet.getCell(row, 6).font = { bold: true };
    row += 2;
  }

  sheet.getCell(row, 1).value = "Rabatt total";
  sheet.getCell(row, 1).font = { bold: true };
  sheet.getCell(row, 6).value = model.discountTotal;
  sheet.getCell(row, 6).numFmt = EXCEL_MONEY_FORMAT;
  row += 1;

  sheet.getCell(row, 1).value = "Total pro Monat";
  sheet.getCell(row, 1).font = { bold: true };
  sheet.getCell(row, 6).value = model.monthlyTotal;
  sheet.getCell(row, 6).numFmt = EXCEL_MONEY_FORMAT;
  row += 1;

  if (model.hasOneTime) {
    sheet.getCell(row, 1).value = "Total einmalig";
    sheet.getCell(row, 1).font = { bold: true };
    sheet.getCell(row, 6).value = model.oneTimeTotal;
    sheet.getCell(row, 6).numFmt = EXCEL_MONEY_FORMAT;
    row += 1;
  }

  row += 1;
  sheet.getCell(row, 1).value = model.priceNote;
  sheet.getCell(row, 1).font = { size: 9, color: { argb: "FF5A6B75" } };
  row += 1;
  sheet.getCell(row, 1).value = model.priceBasisLabel;
  sheet.getCell(row, 1).font = { size: 9, color: { argb: "FF5A6B75" } };
}

function buildPositionsSheet(
  sheet: ExcelJS.Worksheet,
  model: ExportModel,
): void {
  const headers = [
    "Sektor",
    "Produkt",
    "Bereich",
    "Name",
    "Einheit",
    "Anzahl",
    "Einzelpreis",
    "Rabatt %",
    "Total",
    "Abrechnung",
  ];
  headers.forEach((h, i) => {
    const cell = sheet.getCell(1, i + 1);
    cell.value = h;
    cell.font = { bold: true };
    cell.border = { bottom: { style: "thin", color: { argb: "FFE3E9EE" } } };
  });
  sheet.views = [{ state: "frozen", ySplit: 1 }];
  sheet.autoFilter = {
    from: { row: 1, column: 1 },
    to: { row: 1, column: headers.length },
  };

  const widths = [18, 14, 22, 32, 18, 10, 12, 10, 12, 12];
  widths.forEach((w, i) => {
    sheet.getColumn(i + 1).width = w;
  });

  model.flatLines.forEach((line, index) => {
    const row = index + 2;
    sheet.getCell(row, 1).value = line.sectorName;
    sheet.getCell(row, 2).value = line.product;
    sheet.getCell(row, 3).value = line.sectionTitle;
    sheet.getCell(row, 4).value = line.name;
    sheet.getCell(row, 5).value = line.unitLabel;
    sheet.getCell(row, 6).value = line.quantity;
    sheet.getCell(row, 7).value = line.unitPrice;
    sheet.getCell(row, 7).numFmt = EXCEL_MONEY_FORMAT;
    sheet.getCell(row, 8).value = line.discountPercent ?? 0;
    sheet.getCell(row, 9).value = {
      formula: `F${row}*G${row}*(1-H${row}/100)`,
      result: line.total,
    };
    sheet.getCell(row, 9).numFmt = EXCEL_MONEY_FORMAT;
    sheet.getCell(row, 10).value = line.billing;
  });
}
