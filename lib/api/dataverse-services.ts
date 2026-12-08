/**
 * Liefert die nach `ms app add data-source` generierten Services.
 * Solange die Stub-Map leer ist, ist das Ergebnis null.
 */
import { services as stubServices } from "@/src/generated/services/stubs";

export interface DataverseServiceLike {
  getAll: (options?: Record<string, unknown>) => Promise<{
    success: boolean;
    data?: unknown;
    error?: unknown;
    skipToken?: string;
    nextLink?: string;
  }>;
  get: (
    id: string,
    options?: Record<string, unknown>,
  ) => Promise<{ success: boolean; data?: unknown; error?: unknown }>;
  create: (
    record: Record<string, unknown>,
  ) => Promise<{ success: boolean; data?: unknown; error?: unknown }>;
  update: (
    id: string,
    changedFields: Record<string, unknown>,
  ) => Promise<{ success: boolean; data?: unknown; error?: unknown }>;
  delete?: (id: string) => Promise<{ success: boolean; error?: unknown }>;
}

export interface GeneratedServices {
  Sektor?: DataverseServiceLike;
  Schritt?: DataverseServiceLike;
  Baustein?: DataverseServiceLike;
  Kalkulation?: DataverseServiceLike;
  Kalkulationszeile?: DataverseServiceLike;
}

export function getGeneratedServices(): GeneratedServices | null {
  const services = stubServices as GeneratedServices;
  const hasAny = Boolean(
    services.Sektor ||
      services.Schritt ||
      services.Baustein ||
      services.Kalkulation ||
      services.Kalkulationszeile,
  );
  return hasAny ? services : null;
}
