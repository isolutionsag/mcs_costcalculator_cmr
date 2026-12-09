/**
 * Lesen und Schreiben von mcs_kalkulation und mcs_kalkulationsposition
 * über die generierten CMR-Services.
 */
import type { Calculation, CalculationStatus, LineState } from "@/lib/data/types";
import type { CalculationListFilters, CalculationUpdatePatch, CreateCalculationInput, PagedResult } from "@/lib/api/contract";
import { ApiError, DEFAULT_PAGE_SIZE, MAX_PAGE_SIZE } from "@/lib/api/contract";
import {
  KALKULATION_TYP,
  kalkulationToWrite,
  positionToWrite,
  rowToCalculation,
  rowToLine,
  statusToChoice,
  type KalkulationRow,
  type PositionRow,
} from "./platform-record";

interface Operation<T> {
  success: boolean;
  data?: T;
  error?: unknown;
  skipToken?: string;
}

function detail(error: unknown): string {
  if (error instanceof Error) return error.message;
  if (error == null) return "unbekannt";
  return typeof error === "string" ? error : JSON.stringify(error);
}

function unwrap<T>(result: Operation<T>, action: string): T {
  if (!result.success || result.data == null) {
    throw new ApiError(`${action}: ${detail(result.error)}`, "unknown");
  }
  return result.data;
}

async function services() {
  const [{ default: Kalkulation }, { default: Position }] = await Promise.all([
    import("../../generated/services/Mcs_kalkulationsService"),
    import("../../generated/services/Mcs_kalkulationspositionsService"),
  ]);
  return { Kalkulation, Position };
}

const HEADER_SELECT = [
  "mcs_kalkulationid",
  "mcs_name",
  "mcs_kunde",
  "mcs_crmid",
  "mcs_ansprechpartner",
  "mcs_status",
  "mcs_typ",
  "mcs_lizenzmodus",
  "mcs_rabattinprozent",
  "createdon",
].join(",");

function odataText(value: string): string {
  return value.replaceAll("'", "''");
}

function headerFilter(filters: CalculationListFilters): string | undefined {
  const parts: string[] = [];
  if (filters.status && filters.status !== "alle") {
    parts.push(`mcs_status eq ${statusToChoice(filters.status)}`);
  }
  if (filters.type === "Projekt") parts.push(`mcs_typ eq ${KALKULATION_TYP.Projekt}`);
  if (filters.type === "Managed Services") parts.push(`mcs_typ eq ${KALKULATION_TYP.Betrieb}`);
  if (filters.type === "Rahmenvertrag") parts.push(`mcs_typ eq ${KALKULATION_TYP.Rahmenvertrag}`);
  if (filters.query?.trim()) {
    const q = odataText(filters.query.trim());
    parts.push(
      `(contains(mcs_name,'${q}') or contains(mcs_kunde,'${q}') or contains(mcs_ansprechpartner,'${q}'))`,
    );
  }
  return parts.length ? parts.join(" and ") : undefined;
}

async function listPositions(calculationId: string): Promise<PositionRow[]> {
  const { Position } = await services();
  const rows: PositionRow[] = [];
  let skipToken: string | undefined;
  for (;;) {
    const result = await Position.ListRecords({
      $select:
        "mcs_kalkulationspositionid,mcs_newcolumn,mcs_menge,mcs_rabattprozent,mcs_einzelpreis,mcs_preismodell,mcs_npopreis,mcs_buchungsart,mcs_incidentmanagement",
      $filter: `_mcs_kalkulationid_value eq ${calculationId}`,
      $top: 200,
      ...(skipToken ? { $skiptoken: skipToken } : {}),
    });
    const page = unwrap(result, "Positionen lesen");
    rows.push(...((page.value ?? []) as PositionRow[]));
    const next = result.skipToken;
    if (!next || (page.value ?? []).length === 0) break;
    skipToken = next;
  }
  return rows;
}

function linesFrom(rows: PositionRow[]): Record<string, LineState> {
  const lines: Record<string, LineState> = {};
  for (const row of rows) {
    const mapped = rowToLine(row);
    if (mapped) lines[mapped.bausteinId] = mapped.line;
  }
  return lines;
}

export async function listPlatformCalculations(
  filters: CalculationListFilters = {},
): Promise<PagedResult<Calculation>> {
  const { Kalkulation } = await services();
  const pageSize = Math.min(filters.pageSize ?? DEFAULT_PAGE_SIZE, MAX_PAGE_SIZE);
  const result = await Kalkulation.ListRecords({
    $select: HEADER_SELECT,
    $filter: headerFilter(filters),
    $orderby: "createdon desc",
    $top: pageSize,
    ...(filters.skipToken ? { $skiptoken: filters.skipToken } : {}),
  });
  const page = unwrap(result, "Kalkulationen lesen");
  const items: Calculation[] = [];
  for (const row of (page.value ?? []) as KalkulationRow[]) {
    const id = row.mcs_kalkulationid;
    const positions = id ? await listPositions(id) : [];
    items.push(rowToCalculation(row, linesFrom(positions)));
  }
  const next = result.skipToken ?? null;
  return {
    items,
    nextSkipToken: next,
    hasMore: Boolean(next),
    pageSize,
    maxPageSize: MAX_PAGE_SIZE,
  };
}

export async function getPlatformCalculation(id: string): Promise<Calculation | null> {
  const { Kalkulation } = await services();
  const result = await Kalkulation.ListRecords({
    $select: HEADER_SELECT,
    $filter: `mcs_kalkulationid eq ${id}`,
    $top: 1,
  });
  if (!result.success) {
    throw new ApiError(`Kalkulation lesen: ${detail(result.error)}`, "unknown");
  }
  const row = ((result.data?.value ?? []) as KalkulationRow[])[0];
  if (!row) return null;
  const positions = await listPositions(id);
  return rowToCalculation(row, linesFrom(positions));
}

export async function createPlatformCalculation(input: CreateCalculationInput): Promise<Calculation> {
  const { Kalkulation } = await services();
  const result = await Kalkulation.CreateRecord(
    kalkulationToWrite({
      name: input.name,
      customer: input.customer,
      crmId: input.crmId,
      contactPerson: input.contactPerson,
      status: "entwurf",
      type: input.type ?? "Managed Services",
      licenseMode: input.licenseMode ?? "profit",
      licenseDiscountPercent: null,
    }),
  );
  const created = unwrap(result, "Kalkulation anlegen") as KalkulationRow;
  if (!created.mcs_kalkulationid) {
    throw new ApiError("Kalkulation anlegen: keine mcs_kalkulationid.", "unknown");
  }
  return rowToCalculation(created, {});
}

export async function updatePlatformCalculation(
  id: string,
  patch: CalculationUpdatePatch,
): Promise<Calculation> {
  const current = await getPlatformCalculation(id);
  if (!current) throw new ApiError("Kalkulation nicht gefunden.", "not-found");
  const { Kalkulation } = await services();
  const result = await Kalkulation.UpdateRecord(
    id,
    kalkulationToWrite({
      name: patch.name ?? current.name,
      customer: patch.customer ?? current.customer,
      contactPerson: patch.contactPerson ?? current.contactPerson,
      status: patch.status ?? current.status,
      type: current.type,
      licenseMode: patch.licenseMode ?? current.licenseMode,
      licenseDiscountPercent:
        patch.licenseDiscountPercent !== undefined
          ? patch.licenseDiscountPercent
          : current.licenseDiscountPercent,
    }),
  );
  unwrap(result, "Kalkulation speichern");
  return (await getPlatformCalculation(id)) ?? current;
}

export async function upsertPlatformLines(
  calculationId: string,
  lines: Array<{ bausteinId: string; line: LineState }>,
): Promise<void> {
  const { Position } = await services();
  const existing = await listPositions(calculationId);
  const byName = new Map(
    existing
      .filter((row) => row.mcs_newcolumn && row.mcs_kalkulationspositionid)
      .map((row) => [row.mcs_newcolumn as string, row.mcs_kalkulationspositionid as string]),
  );
  for (const entry of lines) {
    const found = byName.get(entry.bausteinId);
    if (!entry.line.included) {
      if (found) {
        const removed = await Position.DeleteRecord(found);
        if (!removed.success) throw new ApiError(`Position löschen: ${detail(removed.error)}`, "unknown");
      }
      continue;
    }
    const payload = positionToWrite(calculationId, entry.bausteinId, entry.line);
    const result = found
      ? await Position.UpdateRecord(found, payload)
      : await Position.CreateRecord(payload);
    if (!result.success) throw new ApiError(`Position speichern: ${detail(result.error)}`, "unknown");
  }
}

export async function setPlatformStatus(id: string, status: CalculationStatus): Promise<Calculation> {
  return updatePlatformCalculation(id, { status });
}

export interface PlatformProbeReport {
  ok: boolean;
  id?: string;
  readName?: string;
  readCustomer?: string;
  readStatus?: string;
  readType?: string;
  readDiscount?: number | null;
  lineQuantity?: number;
  lineDiscount?: number | null;
  linePrice?: number | null;
  goneAfterDelete?: boolean;
  error?: string;
}

/** Legt eine Zeile an, liest sie zurück und löscht sie wieder. */
export async function probePlatformRoundtrip(): Promise<PlatformProbeReport> {
  const stamp = new Date().toISOString();
  const name = `Platform-Probe ${stamp}`;
  let id: string | undefined;
  try {
    const created = await createPlatformCalculation({
      name,
      customer: "Probe",
      contactPerson: "Probe",
      type: "Projekt",
    });
    id = created.id;
    const listed = await listPlatformCalculations({ query: name, pageSize: 5 });
    if (!listed.items.some((item) => item.id === id)) {
      throw new ApiError(
        `Angelegt als ${id}, Liste findet ${listed.items.map((item) => item.id).join(",") || "nichts"}.`,
        "unknown",
      );
    }
    await updatePlatformCalculation(id, { licenseDiscountPercent: 5 });
    await upsertPlatformLines(id, [
      {
        bausteinId: "probe-zeile",
        line: {
          included: true,
          quantity: 2,
          discountPercent: 10,
          priceSnapshot: 15,
        },
      },
    ]);
    const read = await getPlatformCalculation(id);
    const line = read?.lines["probe-zeile"];
    await deletePlatformCalculation(id);
    const after = await getPlatformCalculation(id);
    id = undefined;
    return {
      ok:
        read?.name === name &&
        read.customer === "Probe" &&
        read.status === "entwurf" &&
        read.type === "Projekt" &&
        read.licenseDiscountPercent === 5 &&
        line?.quantity === 2 &&
        line.discountPercent === 10 &&
        line.priceSnapshot === 15 &&
        after == null,
      readName: read?.name,
      readCustomer: read?.customer,
      readStatus: read?.status,
      readType: read?.type,
      readDiscount: read?.licenseDiscountPercent,
      lineQuantity: line?.quantity,
      lineDiscount: line?.discountPercent,
      linePrice: line?.priceSnapshot,
      goneAfterDelete: after == null,
    };
  } catch (cause) {
    if (id) {
      try {
        await deletePlatformCalculation(id);
      } catch {
        /* Die Probe soll keine Zeile liegen lassen. */
      }
    }
    return { ok: false, id, error: cause instanceof Error ? cause.message : String(cause) };
  }
}

export async function deletePlatformCalculation(id: string): Promise<void> {
  const { Kalkulation, Position } = await services();
  const positions = await listPositions(id);
  for (const row of positions) {
    if (!row.mcs_kalkulationspositionid) continue;
    const removed = await Position.DeleteRecord(row.mcs_kalkulationspositionid);
    if (!removed.success) throw new ApiError(`Position löschen: ${detail(removed.error)}`, "unknown");
  }
  const removed = await Kalkulation.DeleteRecord(id);
  if (!removed.success) throw new ApiError(`Kalkulation löschen: ${detail(removed.error)}`, "unknown");
}
