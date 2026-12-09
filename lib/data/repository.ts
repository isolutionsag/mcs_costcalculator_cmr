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

/** CRM-account nur, wenn die Variable genau `platform` ist. `dataverse` bleibt der Kalkulationsschalter. */
export function customersUsePlatform(
  value: string | undefined | null = readDataSource(),
): boolean {
  return value === "platform";
}

function mockCustomers(query: string): CrmCustomer[] {
  const needle = query.trim().toLowerCase();
  const names = [...new Set(seedKalkulationen.map((item) => item.customer))];
  return names
    .filter((name) => name.toLowerCase().includes(needle))
    .map((name) => ({ id: name, name }));
}

function odataText(value: string): string {
  return value.replaceAll("'", "''");
}

async function platformCustomers(query: string): Promise<CrmCustomer[]> {
  const needle = query.trim();
  if (!needle) return [];
  const { default: AccountsService } = await import(
    "../../generated/services/AccountsService"
  );
  const result = await AccountsService.ListRecords({
    $select: "accountid,name",
    $filter: `contains(name,'${odataText(needle)}')`,
    $orderby: "name asc",
    $top: 25,
  });
  if (!result.success) {
    throw result.error ?? new Error("Die Konten konnten nicht gelesen werden.");
  }
  return (result.data.value ?? []).map((row) => ({
    id: row.accountid,
    name: row.name,
  }));
}

/** Suche nach Kontonamen. Standard ist mock, auch wenn die Variable fehlt. */
export async function searchCustomers(
  query: string,
  source: string | undefined | null = readDataSource(),
): Promise<CrmCustomer[]> {
  if (source === "platform") return platformCustomers(query);
  return mockCustomers(query);
}

export { mockApi, dataverseApi };
