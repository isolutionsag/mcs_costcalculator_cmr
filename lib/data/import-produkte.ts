/**
 * Einmaliger Katalogimport nach mcs_produkt.
 * Schreibt nur über den generierten CMR-Service, also unter der Anmeldung der App.
 */
import { bausteine } from "@/lib/data/bausteine";
import {
  Mcs_produktsmcs_art,
  Mcs_produktsmcs_einheit,
  Mcs_produktsmcs_kundentyp,
  Mcs_produktsmcs_sektor,
  Mcs_produktsmcs_zahlungsmodell,
  type Mcs_produktsBase,
} from "../../generated/models/Mcs_produktsModel";
import {
  buildProduktRows,
  validateProduktRows,
  type ProduktRow,
} from "./produkt-import/rows";

export interface ProduktImportProgress {
  phase: "lesen" | "schreiben" | "fertig" | "fehler";
  total: number;
  written: number;
  updated: number;
  deactivated: number;
  skipped: number;
  failed: number;
  message: string;
}

export interface ProduktImportResult {
  total: number;
  written: number;
  updated: number;
  deactivated: number;
  skipped: number;
  failed: number;
  failures: string[];
}

/** Einzelzeilen, die im Katalog nicht mehr vorkommen und nur noch inaktiv bleiben. */
export const STILLGELEGTE_PRODUKTE = [
  "Intune Management mit Incident Management",
  "Intune Management ohne Incident Management",
  "Endpoint Management mit Incident Management",
  "Endpoint Management ohne Incident Management",
] as const;

type ChoiceMap = Record<number, string>;

function choiceValue<T extends ChoiceMap>(map: T, label: string): keyof T {
  const found = Object.entries(map).find(([, value]) => value === label);
  if (!found) throw new Error(`Choice «${label}» steht nicht im generierten Modell.`);
  return Number(found[0]) as keyof T;
}

function clip(value: string, max: number): string {
  const text = value.trim();
  return text.length <= max ? text : text.slice(0, max);
}

function rowKey(name: string, kundentyp: string, zahlungsmodell: string): string {
  return `${name.trim()}\t${kundentyp}\t${zahlungsmodell}`;
}

export function toProduktRecord(row: ProduktRow): Omit<Mcs_produktsBase, "mcs_produktid"> {
  const voraussetzung = clip(row.Voraussetzung, 200);
  const bemerkung = clip(row.Bemerkung, 2000);
  return {
    mcs_name: row.Name.trim(),
    mcs_sektor: choiceValue(Mcs_produktsmcs_sektor, row.Sektor),
    mcs_art: choiceValue(Mcs_produktsmcs_art, row.Art),
    mcs_einheit: choiceValue(Mcs_produktsmcs_einheit, row.Einheit),
    mcs_kundentyp: choiceValue(Mcs_produktsmcs_kundentyp, row.Kundentyp),
    ...(row.Zahlungsmodell
      ? {
          mcs_zahlungsmodell: choiceValue(Mcs_produktsmcs_zahlungsmodell, row.Zahlungsmodell),
        }
      : {}),
    ...(row.Verkaufspreis != null ? { mcs_verkaufspreis: row.Verkaufspreis } : {}),
    ...(row.Mindestmenge != null ? { mcs_mindestmenge: row.Mindestmenge } : {}),
    ...(row.Mindestpreis != null ? { mcs_mindestpreis: row.Mindestpreis } : {}),
    ...(voraussetzung ? { mcs_voraussetzung: voraussetzung } : {}),
    ...(bemerkung ? { mcs_bemerkung: bemerkung } : {}),
    mcs_rabattfaehig: row.Rabattfaehig === "Ja",
    mcs_aktiv: row.Aktiv === "Ja",
    statecode: 0,
  };
}

function labelOf(map: ChoiceMap, value: number | undefined): string {
  if (value == null) return "";
  return map[value] ?? "";
}

interface ExistingProdukt {
  id: string;
  key: string;
  name: string;
}

async function existingProdukte(): Promise<ExistingProdukt[]> {
  const { default: Mcs_produktsService } = await import(
    "../../generated/services/Mcs_produktsService"
  );
  const rows: ExistingProdukt[] = [];
  let skipToken: string | undefined;
  for (;;) {
    const result = await Mcs_produktsService.ListRecords({
      $select: "mcs_produktid,mcs_name,mcs_kundentyp,mcs_zahlungsmodell",
      $top: 500,
      ...(skipToken ? { $skiptoken: skipToken } : {}),
    });
    if (!result.success) {
      throw result.error ?? new Error("Bestehende Produkte konnten nicht gelesen werden.");
    }
    for (const row of result.data.value ?? []) {
      const name = row.mcs_name?.trim();
      const id = row.mcs_produktid;
      if (!name || !id) continue;
      rows.push({
        id,
        name,
        key: rowKey(
          name,
          labelOf(Mcs_produktsmcs_kundentyp, row.mcs_kundentyp),
          labelOf(Mcs_produktsmcs_zahlungsmodell, row.mcs_zahlungsmodell),
        ),
      });
    }
    const next = result.skipToken;
    if (!next || (result.data.value ?? []).length === 0) break;
    skipToken = next;
  }
  return rows;
}

export function katalogZeilen(): ProduktRow[] {
  const built = buildProduktRows(bausteine);
  validateProduktRows(built.rows);
  return built.rows;
}

let inflight: Promise<ProduktImportResult> | null = null;
const listeners = new Set<(progress: ProduktImportProgress) => void>();

function publish(progress: ProduktImportProgress): void {
  for (const listener of listeners) listener(progress);
}

/** Startet höchstens einen Lauf, auch wenn React Strict Mode die Seite zweimal hängt. */
export function importProduktKatalogOnce(
  onProgress?: (progress: ProduktImportProgress) => void,
): Promise<ProduktImportResult> {
  if (onProgress) listeners.add(onProgress);
  if (!inflight) inflight = importProduktKatalog(publish);
  return inflight;
}

export async function importProduktKatalog(
  onProgress?: (progress: ProduktImportProgress) => void,
): Promise<ProduktImportResult> {
  const rows = katalogZeilen();
  onProgress?.({
    phase: "lesen",
    total: rows.length,
    written: 0,
    updated: 0,
    deactivated: 0,
    skipped: 0,
    failed: 0,
    message: `${rows.length} Katalogzeilen, vorhandene Produkte werden gelesen.`,
  });
  const present = await existingProdukte();
  const byKey = new Map(present.map((row) => [row.key, row.id]));
  const { default: Mcs_produktsService } = await import(
    "../../generated/services/Mcs_produktsService"
  );
  const failures: string[] = [];
  let written = 0;
  let updated = 0;
  let deactivated = 0;
  let failed = 0;
  const queue = [...rows];
  const report = () => {
    onProgress?.({
      phase: failed > 0 && written === 0 && updated === 0 ? "fehler" : "schreiben",
      total: rows.length,
      written,
      updated,
      deactivated,
      skipped: 0,
      failed,
      message: `${written} neu, ${updated} aktualisiert, ${deactivated} stillgelegt, ${failed} Fehler.`,
    });
  };
  const workers = Array.from({ length: Math.min(4, queue.length) }, async () => {
    for (;;) {
      const row = queue.shift();
      if (!row) return;
      const key = rowKey(row.Name, row.Kundentyp, row.Zahlungsmodell);
      const existingId = byKey.get(key);
      try {
        const result = existingId
          ? await Mcs_produktsService.UpdateRecord(existingId, toProduktRecord(row))
          : await Mcs_produktsService.CreateRecord(toProduktRecord(row));
        if (result.success) {
          if (existingId) updated += 1;
          else written += 1;
        } else {
          failed += 1;
          const detail =
            result.error instanceof Error ? result.error.message : String(result.error ?? "unbekannt");
          if (failures.length < 8) {
            failures.push(`${row.Name} / ${row.Kundentyp} / ${row.Zahlungsmodell || "(leer)"}: ${detail}`);
          }
        }
      } catch (cause) {
        failed += 1;
        const detail = cause instanceof Error ? cause.message : String(cause);
        if (failures.length < 8) {
          failures.push(`${row.Name} / ${row.Kundentyp} / ${row.Zahlungsmodell || "(leer)"}: ${detail}`);
        }
      }
      report();
    }
  });
  await Promise.all(workers);
  const still = new Set<string>(STILLGELEGTE_PRODUKTE);
  for (const row of present) {
    if (!still.has(row.name)) continue;
    try {
      const result = await Mcs_produktsService.UpdateRecord(row.id, { mcs_aktiv: false });
      if (result.success) deactivated += 1;
      else {
        failed += 1;
        const detail =
          result.error instanceof Error ? result.error.message : String(result.error ?? "unbekannt");
        if (failures.length < 8) failures.push(`${row.name}: ${detail}`);
      }
    } catch (cause) {
      failed += 1;
      const detail = cause instanceof Error ? cause.message : String(cause);
      if (failures.length < 8) failures.push(`${row.name}: ${detail}`);
    }
  }
  const done: ProduktImportResult = {
    total: rows.length,
    written,
    updated,
    deactivated,
    skipped: 0,
    failed,
    failures,
  };
  onProgress?.({
    phase: failed > 0 ? "fehler" : "fertig",
    total: rows.length,
    written,
    updated,
    deactivated,
    skipped: 0,
    failed,
    message:
      failed > 0
        ? `${written} neu, ${updated} aktualisiert, ${deactivated} stillgelegt, ${failed} Fehler.`
        : `${written} neu, ${updated} aktualisiert, ${deactivated} stillgelegt.`,
  });
  return done;
}
