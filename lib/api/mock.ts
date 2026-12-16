import { bausteine } from "@/lib/data/bausteine";
import { seedKalkulationen } from "@/lib/data/kalkulationen";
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
import { assertCanSubmit, assertDiscountApproval } from "@/lib/profile/gates";
import {
  applyProfilePatch,
  defaultsForNewCalculation,
  ensureProfile,
  showsApprovals,
  canPreisabgleich,
  type Benutzerprofil,
} from "@/lib/profile/profil";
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

let profiles: Benutzerprofil[] = [];

function findProfile(objectId: string): Benutzerprofil | null {
  return profiles.find((item) => item.entraObjectId === objectId) ?? null;
}

/** Test-Hilfe: Speicher zurücksetzen. */
export function resetMockCalculations(): void {
  memoryStore = null;
  profiles = [];
  if (typeof localStorage !== "undefined") {
    localStorage.removeItem(STORAGE_KEY);
  }
}

/** Test-Hilfe: Profil der Mock-Benutzerin überschreiben. */
export function setMockProfileForTests(profile: Benutzerprofil): void {
  const index = profiles.findIndex((item) => item.entraObjectId === profile.entraObjectId);
  if (index < 0) profiles.push(profile);
  else profiles[index] = profile;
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
      tenantId: "mock-tenant",
      systemUserId: "mock-system-user-id",
    };
  },

  async ensureBenutzerprofil() {
    const user = await this.getCurrentUser();
    const decision = ensureProfile(findProfile(user.objectId), {
      fullName: user.fullName,
      objectId: user.objectId,
    });
    if (!decision.created && decision.profile.id) return decision.profile;
    const created = {
      ...decision.profile,
      id: `profil-${profiles.length + 1}`,
    };
    profiles.push(created);
    return created;
  },

  async saveBenutzerprofil(patch) {
    const current = await this.ensureBenutzerprofil();
    const next = applyProfilePatch(current, patch);
    if (!next.ok) {
      throw new ApiError("Nur Admin kann die Rolle ändern.", "forbidden");
    }
    const index = profiles.findIndex((item) => item.id === current.id);
    profiles[index] = next.profile;
    return next.profile;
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
    const defaults = defaultsForNewCalculation(await this.ensureBenutzerprofil());
    const calculation: Calculation = {
      id:
        typeof crypto !== "undefined" && "randomUUID" in crypto
          ? crypto.randomUUID()
          : `calc-${Date.now()}`,
      name: input.name.trim(),
      customer: input.customer.trim(),
      crmId: input.crmId?.trim() || undefined,
      contactPerson: input.contactPerson.trim(),
      type: input.type ?? "Managed Services",
      status: "entwurf",
      createdBy: input.createdBy?.trim() || defaults.createdBy,
      createdAt: new Date().toISOString(),
      licenseMode: input.licenseMode ?? defaults.licenseMode,
      defaultBookingType: input.defaultBookingType ?? defaults.defaultBookingType,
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
      const profil = await this.ensureBenutzerprofil();
      assertDiscountApproval(
        profil.rolle,
        { ...all[index], licenseDiscountPercent: patch.licenseDiscountPercent ?? all[index].licenseDiscountPercent },
        bausteine,
      );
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
    assertCanSubmit(current, bausteine);
    const nextLines = { ...current.lines };
    for (const baustein of bausteine) {
      const line = nextLines[baustein.id];
      if (!line?.included) continue;
      nextLines[baustein.id] = {
        ...line,
        pricingModel: line.pricingModel ?? baustein.pricingModel,
        priceSnapshot:
          current.hourlyRate != null && /stunde|hour/i.test(baustein.unitLabel)
            ? current.hourlyRate
            : baustein.price,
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

  async approveCalculation(id: string) {
    const profil = await this.ensureBenutzerprofil();
    if (!showsApprovals(profil.rolle)) {
      throw new ApiError("Nur Lead oder Admin kann freigeben.", "forbidden");
    }
    const all = loadCalculations();
    const index = all.findIndex((item) => item.id === id);
    if (index < 0) throw new ApiError("Kalkulation nicht gefunden.", "not-found");
    if (all[index].status !== "in-pruefung") {
      throw new ApiError("Nur Kalkulationen in Prüfung können freigegeben werden.", "validation");
    }
    all[index] = { ...all[index], status: "fertig" };
    saveCalculations(all);
    return structuredClone(all[index]);
  },

  async requestPreisabgleich() {
    const profil = await this.ensureBenutzerprofil();
    if (!canPreisabgleich(profil.rolle)) {
      throw new ApiError("Nur Admin kann den Preisabgleich auslösen.", "forbidden");
    }
  },

  async listProducts(filters = {}) {
    const { katalogZeilen } = await import("@/lib/data/import-produkte");
    const { filterProdukte, produktAusImportzeile } = await import(
      "@/lib/data/oberflaechen-produkt"
    );
    return filterProdukte(katalogZeilen().map(produktAusImportzeile), filters);
  },

  async getProduct(id: string) {
    const rows = await this.listProducts();
    return rows.find((item) => item.id === id);
  },
};

