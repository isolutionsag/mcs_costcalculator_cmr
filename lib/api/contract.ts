import type { OberflaechenProdukt, ProduktFilter } from "@/lib/data/oberflaechen-produkt";
import type {
  Benutzerprofil,
  BenutzerprofilPatch,
  StandardZahlungsmodell,
} from "@/lib/profile/profil";
import type {
  Baustein,
  Calculation,
  CalculationStatus,
  CalculationType,
  LicenseMode,
  LineState,
  Sector,
  StepDefinition,
} from "@/lib/data/types";

export interface CurrentUser {
  fullName: string;
  email: string;
  objectId: string;
  tenantId: string;
  systemUserId?: string;
}

/** Seitenmarken-Paging (Dataverse kennt kein Offset). */
export interface PagedResult<T> {
  items: T[];
  /** Opaque Token für die nächste Seite (Mock: Index-String; Dataverse: skipToken). */
  nextSkipToken: string | null;
  hasMore: boolean;
  pageSize: number;
  /** Dokumentierte Grenze: max. Datensätze pro Anfrage. */
  maxPageSize: number;
}

export interface CalculationListFilters {
  query?: string;
  type?: CalculationType | "alle";
  status?: CalculationStatus | "alle";
  skipToken?: string | null;
  pageSize?: number;
}

export interface CreateCalculationInput {
  name: string;
  customer: string;
  /** Dataverse-accountid, wenn der Kunde aus dem CRM gewählt wurde. */
  crmId?: string;
  contactPerson: string;
  type?: CalculationType;
  licenseMode?: LicenseMode;
  userCount?: number;
  createdBy?: string;
  defaultBookingType?: StandardZahlungsmodell;
  hourlyRate?: number | null;
}

export interface CalculationUpdatePatch {
  name?: string;
  customer?: string;
  contactPerson?: string;
  licenseMode?: LicenseMode;
  status?: CalculationStatus;
  userCount?: number;
  licenseDiscountPercent?: number | null;
  licenseDiscountApproved?: boolean;
}

export interface LineUpsert {
  bausteinId: string;
  line: LineState;
}

export class ApiError extends Error {
  readonly code: "forbidden" | "not-found" | "validation" | "readonly" | "unknown";

  constructor(
    message: string,
    code: ApiError["code"] = "unknown",
    options?: { cause?: unknown },
  ) {
    super(message, options);
    this.name = "ApiError";
    this.code = code;
  }
}

/**
 * Gemeinsamer Vertrag — Mock und Dataverse implementieren denselben.
 * Screens sprechen nur über diese Schnittstelle.
 */
export interface McsApi {
  getCurrentUser(): Promise<CurrentUser>;
  ensureBenutzerprofil(): Promise<Benutzerprofil>;
  saveBenutzerprofil(patch: BenutzerprofilPatch): Promise<Benutzerprofil>;
  /** Status Freigegeben. Nur Lead und Admin. */
  approveCalculation(id: string): Promise<Calculation>;
  /** Preisabgleich. Nur Admin. */
  requestPreisabgleich(): Promise<void>;

  listSectors(): Promise<Sector[]>;
  getSector(id: string): Promise<Sector | undefined>;

  listSteps(): Promise<StepDefinition[]>;
  getStep(nummer: number): Promise<StepDefinition | undefined>;

  listBausteine(): Promise<Baustein[]>;
  getBaustein(id: string): Promise<Baustein | undefined>;
  listBausteineForStep(
    step: StepDefinition,
    options?: { addonArea?: string },
  ): Promise<Baustein[]>;

  listCalculations(
    filters?: CalculationListFilters,
  ): Promise<PagedResult<Calculation>>;
  getCalculation(id: string): Promise<Calculation | null>;
  createCalculation(input: CreateCalculationInput): Promise<Calculation>;
  updateCalculation(
    id: string,
    patch: CalculationUpdatePatch,
  ): Promise<Calculation>;
  /**
   * Schreibt nur die übergebenen Zeilen (keine unveränderten).
   * Dataverse: Einzel- oder Sammelaufrufe je nach SDK.
   */
  upsertCalculationLines(
    calculationId: string,
    lines: LineUpsert[],
  ): Promise<void>;
  /** Status In Prüfung, Snapshots, Datum — danach schreibgeschützt. */
  submitCalculation(id: string): Promise<Calculation>;

  listProducts(filters?: ProduktFilter): Promise<OberflaechenProdukt[]>;
  getProduct(id: string): Promise<OberflaechenProdukt | undefined>;
}

export const CALCULATION_TYPES: CalculationType[] = [
  "Managed Services",
  "Projekt",
  "Rahmenvertrag",
];

export const CALCULATION_STATUSES: CalculationStatus[] = [
  "entwurf",
  "in-pruefung",
  "fertig",
  "fehler",
];

export const DEFAULT_PAGE_SIZE = 5;
/** Dataverse-Standardlimit beachten; wir fordern bewusst kleine Seiten. */
export const MAX_PAGE_SIZE = 50;

export function assertEditable(calculation: Calculation): void {
  if (calculation.status !== "entwurf") {
    throw new ApiError(
      "Eingereichte Kalkulationen können nicht mehr geändert werden.",
      "readonly",
    );
  }
}

export function clampQuantity(value: number): number {
  if (Number.isNaN(value) || value < 0) return 0;
  return value;
}

export function clampDiscount(
  value: number | null | undefined,
  maxDiscountPercent?: number | null,
): number | null {
  if (value == null || Number.isNaN(value)) return null;
  if (maxDiscountPercent == null || maxDiscountPercent <= 0) return null;
  return Math.min(Math.min(100, maxDiscountPercent), Math.max(0, value));
}
