import type { McsApi } from "./contract";
import {
  createRepository,
  repositoryKindFromEnv,
  type RepositoryKind,
} from "@/lib/data/repository";

export * from "./contract";

export type DataSourceKind = RepositoryKind;

export function requestedDataSource(
  value: string | undefined | null,
): DataSourceKind {
  return repositoryKindFromEnv(value);
}

function readEnv(): string | undefined {
  try {
    return import.meta.env?.VITE_DATA_SOURCE as string | undefined;
  } catch {
    return process.env.VITE_DATA_SOURCE;
  }
}

let apiInstance: McsApi | null = null;

export function getApi(): McsApi {
  if (apiInstance) return apiInstance;
  apiInstance = createRepository(requestedDataSource(readEnv()));
  return apiInstance;
}

/** Test-Hilfe */
export function setApiForTests(api: McsApi | null): void {
  apiInstance = api;
}

export { mockApi, dataverseApi } from "@/lib/data/repository";
