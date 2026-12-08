import type { BenchmarkRow } from "./types";

/**
 * Metagon-Benchmark aus NEW-WAAS-COST-CALC.xlsx Tabelle1 Zeilen 3–15.
 * Stand: C3 «Stand: 2026».
 * Mittelwerte D5/D8/D9/D12/D15 = Eingaben; übrige Mittelwerte und Bänder = Formeln.
 */
export const metagonBenchmark: BenchmarkRow[] = [
  {
    id: "bm-m365-inkl-e3",
    name: "Microsoft 365 Management (inkl. E3)",
    mean: 43,
    lower: 34,
    upper: 52,
    asOf: "2026",
  },
  {
    id: "bm-m365-exkl-e3",
    name: "Microsoft 365 Management (exkl. E3)",
    mean: 7.68,
    lower: -1.32,
    upper: 16.68,
    asOf: "2026",
  },
  {
    id: "bm-intune",
    name: "Microsoft Intune Management",
    mean: 11,
    lower: 7,
    upper: 15,
    asOf: "2026",
  },
  {
    id: "bm-fat-inkl-uhd",
    name: "FAT Client Management inkl. Unterhalt und Helpdesk",
    mean: 44,
    lower: 29,
    upper: 59,
    asOf: "2026",
  },
  {
    id: "bm-fat-exkl-uhd",
    name: "FAT Client Management inkl. Unterhalt und abzgl. UHD",
    mean: 27.59,
    lower: 12.59,
    upper: 42.59,
    asOf: "2026",
  },
  {
    id: "bm-waas",
    name: "Workplace as a Service",
    mean: 46.27,
    lower: 18.27,
    upper: 74.27,
    asOf: "2026",
  },
  {
    id: "bm-telefonie-inkl-lizenz",
    name: "Teams Telefonie inkl. Lizenz",
    mean: 14,
    lower: 11,
    upper: 17,
    asOf: "2026",
  },
  {
    id: "bm-telefonie-exkl-lizenz",
    name: "Teams Telefonie exkl. Lizenz",
    mean: 6.8,
    lower: 3.8,
    upper: 9.8,
    asOf: "2026",
  },
  {
    id: "bm-backup",
    name: "Backup",
    mean: 4,
    lower: 3,
    upper: 5,
    asOf: "2026",
  },
];

export function getBenchmark(id: string | null | undefined): BenchmarkRow | undefined {
  if (!id) return undefined;
  return metagonBenchmark.find((row) => row.id === id);
}
