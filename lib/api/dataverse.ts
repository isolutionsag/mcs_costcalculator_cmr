/**
 * Plattform-Implementierung hinter demselben Vertrag wie Mock.
 *
 * Voraussetzung: Tabellen angelegt und
 * `ms app add data-source --connector shared_commondataserviceforapps --as table --table …`
 * ausgeführt. Die CLI schreibt die Services unter generated/. Diese Datei ruft sie
 * nur über getGeneratedServices() auf.
 *
 * Der Benutzer kommt aus @microsoft/cmr-apps/auth. getContext() liefert in diesem
 * SDK nur appId, environmentId und sessionId, keine E-Mail und keine systemUserId.
 * Ohne Tenant bleibt VITE_DATA_SOURCE auf mock.
 */
import { schritte as fallbackSchritte } from "@/lib/data/schritte";
import { sektoren as fallbackSektoren } from "@/lib/data/sektoren";
import type { Calculation } from "@/lib/data/types";
import {
  ApiError,
  assertEditable,
  clampQuantity,
  MAX_PAGE_SIZE,
  type CalculationListFilters,
  type CreateCalculationInput,
  type CalculationUpdatePatch,
  type CurrentUser,
  type LineUpsert,
  type McsApi,
  type PagedResult,
} from "./contract";
import {
  createPlatformCalculation,
  getPlatformCalculation,
  listPlatformCalculations,
  setPlatformStatus,
  updatePlatformCalculation,
  upsertPlatformLines,
} from "@/lib/data/platform-kalkulation";
import {
  mapSectorRow,
  mapStepRow,
  type CcSchrittRow,
  type CcSektorRow,
} from "./dataverse-mappers";
import { getGeneratedServices } from "./dataverse-services";

function userMessageFromError(error: unknown): never {
  console.error("[Dataverse]", error);
  const text = error instanceof Error ? error.message : String(error);
  if (/403|401|forbidden|access|denied|privilege/i.test(text)) {
    throw new ApiError(
      "Dir fehlt der Zugriff. Bitte wende dich an das MCS-Team.",
      "forbidden",
      { cause: error },
    );
  }
  throw new ApiError(
    "Die Daten konnten nicht geladen werden. Bitte erneut versuchen.",
    "unknown",
    { cause: error },
  );
}

async function requireEditable(id: string): Promise<Calculation> {
  const calculation = await dataverseApi.getCalculation(id);
  if (!calculation) {
    throw new ApiError("Kalkulation nicht gefunden.", "not-found");
  }
  assertEditable(calculation);
  return calculation;
}

export const dataverseApi: McsApi = {
  async getCurrentUser(): Promise<CurrentUser> {
    try {
      const { getUser } = await import("@microsoft/cmr-apps/auth");
      const user = await getUser();
      return {
        fullName: user.fullName || "Unbekannt",
        email: "",
        objectId: user.objectId || "",
      };
    } catch (error) {
      userMessageFromError(error);
    }
  },

  async listSectors() {
    try {
      const services = getGeneratedServices();
      if (!services?.Sektor) {
        return [...fallbackSektoren];
      }
      const result = await services.Sektor.getAll({
        select: ["cc_sektorid", "cc_sektor", "cc_sortierung"],
        orderBy: ["cc_sortierung asc"],
        top: MAX_PAGE_SIZE,
      });
      if (!result.success) throw result.error;
      return (result.data as CcSektorRow[]).map(mapSectorRow);
    } catch (error) {
      userMessageFromError(error);
    }
  },

  async getSector(id: string) {
    const all = await this.listSectors();
    return all.find((item) => item.id === id);
  },

  async listSteps() {
    try {
      const services = getGeneratedServices();
      if (!services?.Schritt) {
        return [...fallbackSchritte];
      }
      const result = await services.Schritt.getAll({
        select: [
          "cc_schrittid",
          "cc_schritt",
          "cc_sektorid",
          "cc_produkt",
          "cc_format",
          "cc_sortierung",
          "cc_gruppierungnach",
          "cc_hatprofitnposchalter",
        ],
        orderBy: ["cc_sortierung asc"],
        top: MAX_PAGE_SIZE,
      });
      if (!result.success) throw result.error;
      return (result.data as CcSchrittRow[]).map(mapStepRow);
    } catch (error) {
      userMessageFromError(error);
    }
  },

  async getStep(nummer: number) {
    const all = await this.listSteps();
    return all.find((item) => item.nummer === nummer);
  },

  async listBausteine() {
    try {
      const { listPlatformProdukte } = await import("@/lib/data/platform-produkt");
      const { produktToBaustein } = await import("@/lib/data/oberflaechen-produkt");
      const { setPlatformBausteinCache } = await import("@/lib/data/produkt-cache");
      const mapped = (await listPlatformProdukte()).map(produktToBaustein);
      setPlatformBausteinCache(mapped);
      return mapped;
    } catch (error) {
      if (error instanceof ApiError) throw error;
      userMessageFromError(error);
    }
  },

  async getBaustein(id: string) {
    const all = await this.listBausteine();
    return all.find((item) => item.id === id);
  },

  async listBausteineForStep(step, options) {
    const { bausteinPasstZuSchritt } = await import("@/lib/data/oberflaechen-produkt");
    const all = await this.listBausteine();
    return all.filter((item) => bausteinPasstZuSchritt(item, step, options));
  },

  async listCalculations(
    filters: CalculationListFilters = {},
  ): Promise<PagedResult<Calculation>> {
    try {
      return await listPlatformCalculations(filters);
    } catch (error) {
      if (error instanceof ApiError) throw error;
      userMessageFromError(error);
    }
  },

  async getCalculation(id: string) {
    try {
      return await getPlatformCalculation(id);
    } catch (error) {
      if (error instanceof ApiError) throw error;
      userMessageFromError(error);
    }
  },

  async createCalculation(input: CreateCalculationInput) {
    try {
      return await createPlatformCalculation(input);
    } catch (error) {
      if (error instanceof ApiError) throw error;
      userMessageFromError(error);
    }
  },

  async updateCalculation(id: string, patch: CalculationUpdatePatch) {
    try {
      await requireEditable(id);
      return await updatePlatformCalculation(id, patch);
    } catch (error) {
      if (error instanceof ApiError) throw error;
      userMessageFromError(error);
    }
  },

  async upsertCalculationLines(calculationId: string, lines: LineUpsert[]) {
    try {
      await requireEditable(calculationId);
      const normalized = lines.map((entry) => ({
        bausteinId: entry.bausteinId,
        line: {
          ...entry.line,
          quantity: clampQuantity(entry.line.quantity),
          discountPercent: entry.line.discountPercent,
        },
      }));
      await upsertPlatformLines(calculationId, normalized);
    } catch (error) {
      if (error instanceof ApiError) throw error;
      userMessageFromError(error);
    }
  },

  async submitCalculation(id: string) {
    try {
      await requireEditable(id);
      return await setPlatformStatus(id, "in-pruefung");
    } catch (error) {
      if (error instanceof ApiError) throw error;
      userMessageFromError(error);
    }
  },

  async listProducts(filters = {}) {
    try {
      const { listPlatformProdukte } = await import("@/lib/data/platform-produkt");
      const { filterProdukte } = await import("@/lib/data/oberflaechen-produkt");
      return filterProdukte(await listPlatformProdukte(), filters);
    } catch (error) {
      if (error instanceof ApiError) throw error;
      userMessageFromError(error);
    }
  },

  async getProduct(id: string) {
    const rows = await this.listProducts();
    return rows.find((item) => item.id === id);
  },
};
