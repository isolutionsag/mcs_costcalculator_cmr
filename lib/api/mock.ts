import { bausteine } from "@/lib/data/bausteine";
import { seedKalkulationen } from "@/lib/data/kalkulationen";
import { resolveProductKategorie } from "@/lib/data/produkt-kategorien";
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
  Sector,
  StepDefinition,
} from "@/lib/data/types";
import { createDefaultLines } from "@/lib/defaults";
import { isLicenseDiscountApprover } from "@/lib/data/lizenz-rabatt";
import {
  ApiError,
  assertEditable,
  clampDiscount,
  clampQuantity,
  DEFAULT_PAGE_SIZE,
  MAX_PAGE_SIZE,
  type CalculationListFilters,
  type CreateCalculationInput,
  type CalculationUpdatePatch,
  type CurrentUser,
  type LineUpsert,
  type McsApi,
  type PagedResult,
} from "./contract";

const STORAGE_KEY = "mcs-api-mock-calculations-v1";

/** Fallback wenn localStorage fehlt (Vitest/Node). */
let memoryStore: Calculation[] | null = null;

function seedClone(): Calculation[] {
  return seedKalkulationen.map((item) => structuredClone(item));
}

function loadCalculations(): Calculation[] {
  if (typeof localStorage === "undefined") {
    if (!memoryStore) memoryStore = seedClone();
    return memoryStore;
  }
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      const seed = seedClone();
      localStorage.setItem(STORAGE_KEY, JSON.stringify(seed));
      return seed;
    }
    return JSON.parse(raw) as Calculation[];
  } catch {
    return seedClone();
  }
}

function saveCalculations(items: Calculation[]): void {
  if (typeof localStorage === "undefined") {
    memoryStore = items;
    return;
  }
  localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
}

/** Test-Hilfe: Speicher zurücksetzen. */
export function resetMockCalculations(): void {
  memoryStore = null;
  if (typeof localStorage !== "undefined") {
    localStorage.removeItem(STORAGE_KEY);
  }
}

function filterAndSort(
  items: Calculation[],
  filters: CalculationListFilters = {},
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

export const mockApi: McsApi = {
  async getCurrentUser(): Promise<CurrentUser> {
    return {
      fullName: "Loan Delessert",
      email: "loan.delessert@isolutions.ch",
      objectId: "mock-object-id",
      systemUserId: "mock-system-user-id",
    };
  },

  async listSectors(): Promise<Sector[]> {
    return [...sektoren];
  },

  async getSector(id: string) {
    return sektoren.find((item) => item.id === id);
  },

  async listSteps(): Promise<StepDefinition[]> {
    return [...schritte];
  },

  async getStep(nummer: number) {
    return schritte.find((item) => item.nummer === nummer);
  },

  async listBausteine(): Promise<Baustein[]> {
    return [...bausteine];
  },

  async getBaustein(id: string) {
    return bausteine.find((item) => item.id === id);
  },

  async listBausteineForStep(step, options) {
    if (!step.productFilter || step.sectorId === "alle") return [];
    return bausteine.filter((item) => {
      if (item.sectorId !== step.sectorId) return false;
      if (item.product !== step.productFilter) return false;
      if (options?.addonArea) return item.addonArea === options.addonArea;
      return true;
    });
  },

  async listCalculations(
    filters: CalculationListFilters = {},
  ): Promise<PagedResult<Calculation>> {
    const pageSize = Math.min(
      filters.pageSize ?? DEFAULT_PAGE_SIZE,
      MAX_PAGE_SIZE,
    );
    const all = filterAndSort(loadCalculations(), filters);
    const offset = filters.skipToken ? Number(filters.skipToken) || 0 : 0;
    const slice = all.slice(offset, offset + pageSize);
    const nextOffset = offset + slice.length;
    const hasMore = nextOffset < all.length;
    return {
      items: slice.map((item) => structuredClone(item)),
      nextSkipToken: hasMore ? String(nextOffset) : null,
      hasMore,
      pageSize,
      maxPageSize: MAX_PAGE_SIZE,
    };
  },

  async getCalculation(id: string) {
    const found = loadCalculations().find((item) => item.id === id);
    return found ? structuredClone(found) : null;
  },

  async createCalculation(input: CreateCalculationInput) {
    const calculation: Calculation = {
      id:
        typeof crypto !== "undefined" && "randomUUID" in crypto
          ? crypto.randomUUID()
          : `calc-${Date.now()}`,
      name: input.name.trim(),
      customer: input.customer.trim(),
      contactPerson: input.contactPerson.trim(),
      type: input.type ?? "Managed Services",
      status: "entwurf",
      createdBy: "Loan Delessert",
      createdAt: new Date().toISOString(),
      licenseMode: input.licenseMode ?? "profit",
      userCount: Math.max(1, input.userCount ?? 1),
      lines: createDefaultLines(),
    };
    const all = loadCalculations();
    all.unshift(calculation);
    saveCalculations(all);
    return structuredClone(calculation);
  },

  async updateCalculation(id: string, patch: CalculationUpdatePatch) {
    const all = loadCalculations();
    const index = all.findIndex((item) => item.id === id);
    if (index < 0) throw new ApiError("Kalkulation nicht gefunden.", "not-found");
    assertEditable(all[index]);
    if (patch.licenseDiscountApproved === true) {
      const user = await this.getCurrentUser();
      if (!isLicenseDiscountApprover(user.fullName)) {
        throw new ApiError(
          "Nur Bernhard kann diesen Rabatt freigeben.",
          "forbidden",
        );
      }
    }
    all[index] = { ...all[index], ...patch };
    saveCalculations(all);
    return structuredClone(all[index]);
  },

  async upsertCalculationLines(calculationId: string, lines: LineUpsert[]) {
    const all = loadCalculations();
    const index = all.findIndex((item) => item.id === calculationId);
    if (index < 0) throw new ApiError("Kalkulation nicht gefunden.", "not-found");
    assertEditable(all[index]);
    const nextLines = { ...all[index].lines };
    for (const entry of lines) {
      const baustein = bausteine.find((item) => item.id === entry.bausteinId);
      nextLines[entry.bausteinId] = {
        included: entry.line.included,
        quantity: clampQuantity(entry.line.quantity),
        discountPercent: clampDiscount(
          entry.line.discountPercent,
          baustein?.maxDiscountPercent,
        ),
        pricingModel: entry.line.pricingModel,
        priceSnapshot: entry.line.priceSnapshot,
        priceSnapshotNpo: entry.line.priceSnapshotNpo,
        flatPriceSnapshot: entry.line.flatPriceSnapshot,
      };
    }
    all[index] = { ...all[index], lines: nextLines };
    saveCalculations(all);
  },

  async submitCalculation(id: string) {
    const all = loadCalculations();
    const index = all.findIndex((item) => item.id === id);
    if (index < 0) throw new ApiError("Kalkulation nicht gefunden.", "not-found");
    assertEditable(all[index]);
    const current = all[index];
    const nextLines = { ...current.lines };
    for (const baustein of bausteine) {
      const line = nextLines[baustein.id];
      if (!line?.included) continue;
      nextLines[baustein.id] = {
        ...line,
        pricingModel: line.pricingModel ?? baustein.pricingModel,
        priceSnapshot: baustein.price,
        priceSnapshotNpo: baustein.priceNpo ?? null,
        flatPriceSnapshot: baustein.flatPrice ?? null,
      };
    }
    all[index] = {
      ...current,
      lines: nextLines,
      status: "in-pruefung" as CalculationStatus,
    };
    saveCalculations(all);
    return structuredClone(all[index]);
  },

  async listProducts(filters = {}) {
    const query = filters.query?.trim().toLowerCase() ?? "";
    return allCatalogProducts.filter((item) => {
      const kategorie = resolveProductKategorie(item.id);
      if (!kategorie) return false;
      if (filters.line && filters.line !== "alle" && kategorie !== filters.line) {
        return false;
      }
      if (!query) return true;
      return (
        item.name.toLowerCase().includes(query) ||
        item.hinweis.toLowerCase().includes(query)
      );
    });
  },

  async getProduct(id: string) {
    return allCatalogProducts.find((item) => item.id === id);
  },
};

export type { CatalogProduct, ProductLine };
