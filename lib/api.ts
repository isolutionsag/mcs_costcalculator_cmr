/**
 * Fassade: asynchroner Vertrag über getApi(), plus synchrone Stammdaten-Helfer
 * für Calc/Totals (Seed), die in beiden Modi dieselben Mock-Stammdaten nutzen,
 * bis Dataverse-Services generiert und gecacht sind.
 */
export { getApi, mockApi, dataverseApi, requestedDataSource, setApiForTests } from "./api/index";
export type {
  McsApi,
  CurrentUser,
  PagedResult,
  CalculationListFilters,
  CreateCalculationInput,
  CalculationUpdatePatch,
  LineUpsert,
  DataSourceKind,
} from "./api/index";
export {
  ApiError,
  CALCULATION_TYPES,
  CALCULATION_STATUSES,
  DEFAULT_PAGE_SIZE,
  MAX_PAGE_SIZE,
  assertEditable,
  clampQuantity,
  clampDiscount,
} from "./api/contract";

import { bausteine } from "@/lib/data/bausteine";
import { seedKalkulationen } from "@/lib/data/kalkulationen";
import {
  resolveProductKategorie,
  resolveWaasUnterkategorie,
  type WaasUnterkategorie,
} from "@/lib/data/produkt-kategorien";
import {
  catalogProducts,
  type CatalogProduct,
  type ProductLine,
} from "@/lib/data/produkte";
import { waasCatalogProducts } from "@/lib/data/waas-katalog";

const allCatalogProducts: CatalogProduct[] = [
  ...catalogProducts,
  ...waasCatalogProducts,
];
import { schritte } from "@/lib/data/schritte";
import { sektoren } from "@/lib/data/sektoren";
import type {
  Baustein,
  Calculation,
  CalculationStatus,
  CalculationType,
  Sector,
  StepDefinition,
} from "@/lib/data/types";
import { createDefaultLines } from "@/lib/defaults";
import { listBausteineForStepSync } from "@/lib/data/accessors";
import { bausteinPasstZuSchritt } from "@/lib/data/oberflaechen-produkt";
import { readPlatformBausteinCache } from "@/lib/data/produkt-cache";
import { requestedDataSource } from "@/lib/api/index";

/** @deprecated Nutze getApi().listSectors() — Sync nur für Seed/Calc. */
export function listSectors(): Sector[] {
  return [...sektoren];
}

export function getSector(id: string): Sector | undefined {
  return sektoren.find((sector) => sector.id === id);
}

export function listSteps(): StepDefinition[] {
  return [...schritte];
}

export function getStep(nummer: number): StepDefinition | undefined {
  return schritte.find((step) => step.nummer === nummer);
}

function platformKatalogAktiv(): boolean {
  try {
    return requestedDataSource(import.meta.env?.VITE_DATA_SOURCE) === "platform";
  } catch {
    return requestedDataSource(process.env.VITE_DATA_SOURCE) === "platform";
  }
}

export function listBausteine(): Baustein[] {
  if (platformKatalogAktiv()) return readPlatformBausteinCache();
  return [...bausteine];
}

export function getBaustein(id: string): Baustein | undefined {
  return listBausteine().find((item) => item.id === id);
}

export function listBausteineForStep(
  step: StepDefinition,
  options?: { addonArea?: string },
): Baustein[] {
  if (platformKatalogAktiv()) {
    return readPlatformBausteinCache().filter((item) =>
      bausteinPasstZuSchritt(item, step, options),
    );
  }
  return listBausteineForStepSync(step, options);
}

export function listSeedCalculations(): Calculation[] {
  return seedKalkulationen.map((item) => structuredClone(item));
}

export function buildNewCalculation(input: {
  name: string;
  customer: string;
  contactPerson: string;
  type?: CalculationType;
  createdBy?: string;
}): Calculation {
  return {
    id:
      typeof crypto !== "undefined" && "randomUUID" in crypto
        ? crypto.randomUUID()
        : `calc-${Date.now()}`,
    name: input.name.trim(),
    customer: input.customer.trim(),
    contactPerson: input.contactPerson.trim(),
    type: input.type ?? "Managed Services",
    status: "entwurf",
    createdBy: input.createdBy ?? "Aktuelle Benutzerin",
    createdAt: new Date().toISOString(),
    licenseMode: "profit",
    userCount: 1,
    lines: createDefaultLines(),
  };
}

export function filterCalculations(
  items: Calculation[],
  filters: {
    query?: string;
    type?: CalculationType | "alle";
    status?: CalculationStatus | "alle";
  },
): Calculation[] {
  const query = filters.query?.trim().toLowerCase() ?? "";
  return items
    .filter((item) => {
      if (filters.type && filters.type !== "alle" && item.type !== filters.type) {
        return false;
      }
      if (
        filters.status &&
        filters.status !== "alle" &&
        item.status !== filters.status
      ) {
        return false;
      }
      if (!query) return true;
      return (
        item.name.toLowerCase().includes(query) ||
        item.customer.toLowerCase().includes(query) ||
        item.contactPerson.toLowerCase().includes(query) ||
        item.createdBy.toLowerCase().includes(query)
      );
    })
    .sort(
      (a, b) =>
        new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
    );
}

export function listProducts(): CatalogProduct[] {
  return allCatalogProducts;
}

export function getProduct(id: string): CatalogProduct | undefined {
  return allCatalogProducts.find((item) => item.id === id);
}

export function filterProducts(
  items: CatalogProduct[],
  filters: {
    query?: string;
    line?: ProductLine | "alle";
    waasUnter?: WaasUnterkategorie;
  },
): CatalogProduct[] {
  const query = filters.query?.trim().toLowerCase() ?? "";
  return items.filter((item) => {
    const kategorie = resolveProductKategorie(item.id);
    // Nur Produkte aus den bestätigten Kategorie-Listen
    if (!kategorie) return false;
    if (filters.line && filters.line !== "alle" && kategorie !== filters.line) {
      return false;
    }
    if (
      filters.waasUnter &&
      resolveWaasUnterkategorie(item.id) !== filters.waasUnter
    ) {
      return false;
    }
    if (!query) return true;
    return (
      item.name.toLowerCase().includes(query) ||
      item.hinweis.toLowerCase().includes(query)
    );
  });
}
