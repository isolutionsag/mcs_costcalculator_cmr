/**
 * Einziger Schalter für den Datenzugriff.
 *
 * mock läuft ohne Tenant und ist der Standard für Tests und `ms app dev`.
 * platform nutzt die Services, die `ms app add data-source` erzeugt.
 * Kunden aus CRM-account nur bei VITE_DATA_SOURCE=platform, und dort nur lesend.
 */
import type { McsApi } from "@/lib/api/contract";
import { dataverseApi } from "@/lib/api/dataverse";
import { mockApi } from "@/lib/api/mock";
import { CRM_DATAVERSE_ENVIRONMENT_ID } from "@/lib/data/crm";
import { seedKalkulationen } from "@/lib/data/kalkulationen";

export type RepositoryKind = "mock" | "platform";

export interface CrmCustomer {
  id: string;
  name: string;
}

export function repositoryKindFromEnv(
  value: string | undefined | null,
): RepositoryKind {
  return value === "platform" || value === "dataverse" ? "platform" : "mock";
}

export function createRepository(kind: RepositoryKind): McsApi {
  return kind === "platform" ? dataverseApi : mockApi;
}

function readDataSource(): string | undefined {
  try {
    return import.meta.env?.VITE_DATA_SOURCE as string | undefined;
  } catch {
    return process.env.VITE_DATA_SOURCE;
  }
}

/** CRM-Lesen ist an, wenn die App im Host läuft oder VITE_DATA_SOURCE genau `platform` ist. */
export function readsCrm(
  source: string | undefined | null = readDataSource(),
): boolean {
  return useCrm(source);
}

/** CRM-account nur, wenn die Variable genau `platform` ist. `dataverse` bleibt der Kalkulationsschalter. */
export function customersUsePlatform(
  value: string | undefined | null = readDataSource(),
): boolean {
  return value === "platform";
}

function embeddedInHost(): boolean {
  try {
    return typeof window !== "undefined" && window.parent !== window;
  } catch {
    return false;
  }
}

/** CRM nur mit gesetzter Environment-ID. Sonst die lokalen Beispielkunden, ohne Fehler. */
function useCrm(source: string | null | undefined): boolean {
  if (!CRM_DATAVERSE_ENVIRONMENT_ID.trim()) return false;
  if (source === "mock" || source === "dataverse") return false;
  if (source === "platform") return true;
  return embeddedInHost();
}

function mockCustomers(query: string): CrmCustomer[] {
  const needle = query.trim().toLowerCase();
  const names = [...new Set(seedKalkulationen.map((item) => item.customer))];
  return names
    .filter((name) => name.toLowerCase().includes(needle))
    .sort((a, b) => a.localeCompare(b, "de"))
    .map((name) => ({ id: name, name }));
}

function odataText(value: string): string {
  return value.replaceAll("'", "''");
}

function failureText(error: unknown): string {
  if (error instanceof Error && error.message) return error.message;
  if (typeof error === "string" && error) return error;
  if (error && typeof error === "object" && "message" in error) {
    const message = (error as { message?: unknown }).message;
    if (typeof message === "string" && message) return message;
  }
  try {
    return JSON.stringify(error);
  } catch {
    return "Die Konten konnten nicht gelesen werden.";
  }
}

async function platformCustomers(query: string): Promise<CrmCustomer[]> {
  const needle = query.trim();
  const filter = needle
    ? `statecode eq 0 and contains(name,'${odataText(needle)}')`
    : "statecode eq 0";
  const { default: AccountsService } = await import(
    "../../generated/services/AccountsService"
  );
  const result = await AccountsService.ListRecords({
    $select: "accountid,name",
    $filter: filter,
    $orderby: "name asc",
    $top: 50,
  });
  if (!result.success) {
    throw new Error(failureText(result.error));
  }
  return (result.data?.value ?? [])
    .filter((row) => row.accountid && row.name?.trim())
    .map((row) => ({
      id: row.accountid,
      name: row.name.trim(),
    }));
}

/** Suche nach Kontonamen. Ohne CRM nur die Beispielkunden. Ein Lesefehler geht in die Oberfläche. */
export async function searchCustomers(
  query: string,
  source: string | undefined | null = readDataSource(),
): Promise<CrmCustomer[]> {
  if (!useCrm(source)) return mockCustomers(query);
  return platformCustomers(query);
}

export { mockApi, dataverseApi };
