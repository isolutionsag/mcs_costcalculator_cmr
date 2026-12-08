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
import { bausteine as fallbackBausteine } from "@/lib/data/bausteine";
import { resolveProductKategorie } from "@/lib/data/produkt-kategorien";
import { catalogProducts } from "@/lib/data/produkte";
import { waasCatalogProducts } from "@/lib/data/waas-katalog";

const allCatalogProducts = [...catalogProducts, ...waasCatalogProducts];
import { schritte as fallbackSchritte } from "@/lib/data/schritte";
import { sektoren as fallbackSektoren } from "@/lib/data/sektoren";
import type { Calculation, LineState } from "@/lib/data/types";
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
import {
  mapBausteinRow,
  mapCalculationRow,
  mapCalculationToWrite,
  mapLineRow,
  mapLineToWrite,
  mapSectorRow,
  mapStepRow,
  STATUS_ENTWURF,
  STATUS_IN_PRUEFUNG,
  type CcBausteinRow,
  type CcKalkulationRow,
  type CcKalkulationszeileRow,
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
      const services = getGeneratedServices();
      if (!services?.Baustein) {
        return [...fallbackBausteine];
      }
      const result = await services.Baustein.getAll({
        filter: "cc_aktiv eq true",
        select: [
          "cc_bausteinid",
          "cc_baustein",
          "cc_schrittid",
          "cc_beschreibung",
          "cc_gruppe",
          "cc_einheit",
          "cc_preis",
          "cc_preisnpo",
          "cc_standardmenge",
          "cc_abrechnung",
          "cc_maxrabattprozent",
          "cc_aktiv",
        ],
        top: 500,
      });
      if (!result.success) throw result.error;
      const steps = await this.listSteps();
      return (result.data as CcBausteinRow[]).map((row) =>
        mapBausteinRow(row, steps),
      );
    } catch (error) {
      userMessageFromError(error);
    }
  },

  async getBaustein(id: string) {
    const all = await this.listBausteine();
    return all.find((item) => item.id === id);
  },

  async listBausteineForStep(step, options) {
    const all = await this.listBausteine();
    if (!step.productFilter || step.sectorId === "alle") return [];
    return all.filter((item) => {
      if (item.sectorId !== step.sectorId) return false;
      if (item.product !== step.productFilter) return false;
      if (options?.addonArea) return item.addonArea === options.addonArea;
      return true;
    });
  },

  async listCalculations(
    filters: CalculationListFilters = {},
  ): Promise<PagedResult<Calculation>> {
    try {
      const services = getGeneratedServices();
      if (!services?.Kalkulation) {
        throw new ApiError(
          "Dataverse-Dienste fehlen. Bitte Datenquellen generieren (siehe docs/deploy.md).",
          "unknown",
        );
      }

      const pageSize = Math.min(
        filters.pageSize ?? DEFAULT_PAGE_SIZE,
        MAX_PAGE_SIZE,
      );
      const filterParts: string[] = [];
      if (filters.status && filters.status !== "alle") {
        const map: Record<string, number> = {
          entwurf: STATUS_ENTWURF,
          "in-pruefung": STATUS_IN_PRUEFUNG,
          fertig: 100000002,
        };
        const value = map[filters.status];
        if (value != null) filterParts.push(`cc_status eq ${value}`);
      }
      if (filters.query?.trim()) {
        const q = filters.query.trim().replace(/'/g, "''");
        filterParts.push(
          `(contains(cc_kalkulation,'${q}') or contains(cc_kunde,'${q}') or contains(cc_ansprechpartner,'${q}'))`,
        );
      }

      const result = await services.Kalkulation.getAll({
        select: [
          "cc_kalkulationid",
          "cc_kalkulation",
          "cc_kunde",
          "cc_ansprechpartner",
          "cc_organisation",
          "cc_status",
          "cc_eingereichtam",
          "createdon",
          "ownerid",
          "owneridname",
        ],
        filter: filterParts.length ? filterParts.join(" and ") : undefined,
        orderBy: ["createdon desc"],
        top: pageSize,
        maxPageSize: pageSize,
        skipToken: filters.skipToken ?? undefined,
      });

      if (!result.success) throw result.error;
      const rows = (result.data as CcKalkulationRow[]) ?? [];
      const items: Calculation[] = [];
      for (const row of rows) {
        const lines = await loadLinesForCalculation(row.cc_kalkulationid!);
        items.push(mapCalculationRow(row, lines));
      }

      // SDK liefert je nach Version skipToken oder nextLink — beides abfangen
      const next =
        (result as { skipToken?: string; nextLink?: string }).skipToken ??
        (result as { nextLink?: string }).nextLink ??
        null;

      return {
        items,
        nextSkipToken: next,
        hasMore: Boolean(next),
        pageSize,
        maxPageSize: MAX_PAGE_SIZE,
      };
    } catch (error) {
      if (error instanceof ApiError) throw error;
      userMessageFromError(error);
    }
  },

  async getCalculation(id: string) {
    try {
      const services = getGeneratedServices();
      if (!services?.Kalkulation) return null;
      const result = await services.Kalkulation.get(id, {
        select: [
          "cc_kalkulationid",
          "cc_kalkulation",
          "cc_kunde",
          "cc_ansprechpartner",
          "cc_organisation",
          "cc_status",
          "cc_eingereichtam",
          "createdon",
          "owneridname",
        ],
      });
      if (!result.success || !result.data) return null;
      const lines = await loadLinesForCalculation(id);
      return mapCalculationRow(result.data as CcKalkulationRow, lines);
    } catch (error) {
      userMessageFromError(error);
    }
  },

  async createCalculation(input: CreateCalculationInput) {
    try {
      const services = getGeneratedServices();
      if (!services?.Kalkulation) {
        throw new ApiError(
          "Dataverse-Dienste fehlen. Bitte Datenquellen generieren.",
          "unknown",
        );
      }
      const payload = mapCalculationToWrite({
        name: input.name.trim(),
        customer: input.customer.trim(),
        contactPerson: input.contactPerson.trim(),
        licenseMode: input.licenseMode ?? "profit",
        status: "entwurf",
      });
      const result = await services.Kalkulation.create(payload);
      if (!result.success || !result.data) throw result.error;
      const id = (result.data as CcKalkulationRow).cc_kalkulationid!;
      return (await this.getCalculation(id))!;
    } catch (error) {
      if (error instanceof ApiError) throw error;
      userMessageFromError(error);
    }
  },

  async updateCalculation(id: string, patch: CalculationUpdatePatch) {
    try {
      await requireEditable(id);
      const services = getGeneratedServices();
      if (!services?.Kalkulation) {
        throw new ApiError("Dataverse-Dienste fehlen.", "unknown");
      }
      const result = await services.Kalkulation.update(
        id,
        mapCalculationToWrite(patch),
      );
      if (!result.success) throw result.error;
      return (await this.getCalculation(id))!;
    } catch (error) {
      if (error instanceof ApiError) throw error;
      userMessageFromError(error);
    }
  },

  async upsertCalculationLines(calculationId: string, lines: LineUpsert[]) {
    try {
      await requireEditable(calculationId);
      const services = getGeneratedServices();
      if (!services?.Kalkulationszeile) {
        throw new ApiError("Dataverse-Dienste fehlen.", "unknown");
      }

      const existing = await loadLineRows(calculationId);
      const byBaustein = new Map(
        existing.map((row) => [row.cc_bausteinid as string, row]),
      );

      for (const entry of lines) {
        const quantity = clampQuantity(entry.line.quantity);
        const discount = clampDiscount(entry.line.discountPercent);
        const payload = mapLineToWrite(calculationId, entry.bausteinId, {
          ...entry.line,
          quantity,
          discountPercent: discount,
        });
        const found = byBaustein.get(entry.bausteinId);
        if (found?.cc_kalkulationszeileid) {
          const result = await services.Kalkulationszeile.update(
            found.cc_kalkulationszeileid,
            payload,
          );
          if (!result.success) throw result.error;
        } else {
          const result = await services.Kalkulationszeile.create(payload);
          if (!result.success) throw result.error;
        }
      }
    } catch (error) {
      if (error instanceof ApiError) throw error;
      userMessageFromError(error);
    }
  },

  async submitCalculation(id: string) {
    try {
      const calculation = await requireEditable(id);
      const services = getGeneratedServices();
      if (!services?.Kalkulation || !services.Kalkulationszeile || !services.Baustein) {
        throw new ApiError("Dataverse-Dienste fehlen.", "unknown");
      }

      const lineRows = await loadLineRows(id);
      for (const row of lineRows) {
        if (!row.cc_kalkulationszeileid || !row.cc_bausteinid) continue;
        const bausteinResult = await services.Baustein.get(row.cc_bausteinid, {
          select: ["cc_preis", "cc_preisnpo"],
        });
        if (!bausteinResult.success || !bausteinResult.data) continue;
        const baustein = bausteinResult.data as CcBausteinRow;
        const snap = await services.Kalkulationszeile.update(
          row.cc_kalkulationszeileid,
          {
            cc_preissnapshot: baustein.cc_preis ?? null,
            cc_preissnapshotnpo: baustein.cc_preisnpo ?? null,
          },
        );
        if (!snap.success) throw snap.error;
      }

      const result = await services.Kalkulation.update(id, {
        cc_status: STATUS_IN_PRUEFUNG,
        cc_eingereichtam: new Date().toISOString(),
      });
      if (!result.success) throw result.error;

      void calculation;
      return (await this.getCalculation(id))!;
    } catch (error) {
      if (error instanceof ApiError) throw error;
      userMessageFromError(error);
    }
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

async function loadLineRows(
  calculationId: string,
): Promise<CcKalkulationszeileRow[]> {
  const services = getGeneratedServices();
  if (!services?.Kalkulationszeile) return [];
  const result = await services.Kalkulationszeile.getAll({
    filter: `_cc_kalkulationid_value eq ${calculationId}`,
    select: [
      "cc_kalkulationszeileid",
      "cc_kalkulationid",
      "cc_bausteinid",
      "cc_enthalten",
      "cc_menge",
      "cc_rabattprozent",
      "cc_preissnapshot",
      "cc_preissnapshotnpo",
    ],
    top: 500,
  });
  if (!result.success) throw result.error;
  return (result.data as CcKalkulationszeileRow[]) ?? [];
}

async function loadLinesForCalculation(
  calculationId: string,
): Promise<Record<string, LineState>> {
  const rows = await loadLineRows(calculationId);
  const lines: Record<string, LineState> = {};
  for (const row of rows) {
    const mapped = mapLineRow(row);
    if (mapped) lines[mapped.bausteinId] = mapped.line;
  }
  return lines;
}
