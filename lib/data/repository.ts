/**
 * Einziger Schalter für den Datenzugriff.
 *
 * mock läuft ohne Tenant und ist der Standard für Tests und `ms app dev`.
 * platform nutzt die Services, die `ms app add data-source` erzeugt.
 * Solange diese Services fehlen, fallen Katalog-Leser auf die lokalen Daten zurück
 * und Schreibaufrufe melden, dass die Verbindung fehlt.
 */
import type { McsApi } from "@/lib/api/contract";
import { dataverseApi } from "@/lib/api/dataverse";
import { mockApi } from "@/lib/api/mock";

export type RepositoryKind = "mock" | "platform";

export function repositoryKindFromEnv(
  value: string | undefined | null,
): RepositoryKind {
  return value === "platform" || value === "dataverse" ? "platform" : "mock";
}

export function createRepository(kind: RepositoryKind): McsApi {
  return kind === "platform" ? dataverseApi : mockApi;
}

export { mockApi, dataverseApi };
