import { assertLiveConfig, type MarketplaceConfig } from "./config";
import {
  MOCK_MARKETPLACE_ID,
  MOCK_SESSION_TOKEN,
  filterServices,
  mockAvailableServices,
  mockMarketplaces,
  mockMfaMethods,
  mockServices,
  mockSpecialDeal,
} from "./mock";
import { looksLikeXml, redact, xmlFaultMessage } from "./redact";
import type {
  AvailableServiceFilter,
  AuthErrorBody,
  Charge,
  ChargeFilters,
  MarketplaceInfo,
  MarketplaceServiceInfo,
  MfaMethod,
  SimpleProductInfo,
  SpecialDealInfo,
} from "./types";

export const MFA_REQUIRED_MESSAGE =
  "MFA noetig. Fuer automatische Abrufe braucht der API-Benutzer eine MFA-Ausnahme oder es muss CompleteSessionAuthentication manuell ausgefuehrt werden.";

export const AUTH_FAILED_MESSAGE = "Benutzername oder Passwort falsch";

export const MFA_SETUP_MESSAGE =
  "MFA muss fuer den Benutzer erst eingerichtet werden, das wird von der Simple API nicht abgedeckt. Bitte Martin kontaktieren.";

export const PATH_NOT_FOUND_MESSAGE =
  "Pfad nicht gefunden, MARKETPLACE_BASE_URL pruefen (API-Pfad, nicht nur die Website)";

const SESSION_HEADER = "Authenticate";

/** Login, den marketplace.isolutions.ch unter der Basis-URL wirklich anbietet. */
export const AUTHENTICATE_PATH =
  "/DataModel/service.svc/rest/IAuthorizationService/Authenticate";

export const LIST_MARKETPLACES_PATH =
  "/DataModel/service.svc/rest/IMarketplaceService/ListMarketplaces";

export class MarketplaceError extends Error {
  readonly status: number | null;

  constructor(message: string, status: number | null = null) {
    super(message);
    this.name = "MarketplaceError";
    this.status = status;
  }
}

export class MfaRequiredError extends MarketplaceError {
  readonly methods: MfaMethod[];

  constructor(methods: MfaMethod[]) {
    super(MFA_REQUIRED_MESSAGE, null);
    this.name = "MfaRequiredError";
    this.methods = methods;
  }
}

export interface MarketplaceApi {
  getSessionToken(): Promise<string>;
  completeSessionAuthentication(): Promise<string>;
  getMarketplaces(): Promise<MarketplaceInfo[]>;
  listMarketplaceServices(marketplaceId: string): Promise<MarketplaceServiceInfo[]>;
  getAvailableServicesForMarketplace(
    marketplaceId: string,
    filters?: AvailableServiceFilter[],
  ): Promise<SimpleProductInfo[]>;
  getMarketplaceServiceCharges(
    marketplaceId: string,
    filters?: ChargeFilters,
  ): Promise<MarketplaceServiceInfo[]>;
  getServiceInformation(
    marketplaceId: string,
    serviceId: string,
  ): Promise<MarketplaceServiceInfo>;
  getSpecialDeal(accountId: string): Promise<SpecialDealInfo>;
}

type LogLevel = "info" | "warn" | "error";

export interface ClientOptions {
  config: MarketplaceConfig;
  fetchImpl?: typeof fetch;
  now?: () => number;
  logger?: (level: LogLevel, message: string) => void;
}

/**
 * Lesender Marketplace-Client. Läuft in Node, nicht im Browser.
 * Schreibende Endpunkte gibt es hier nicht.
 */
export function createMarketplaceClient(options: ClientOptions): MarketplaceApi {
  if (typeof window !== "undefined") {
    throw new MarketplaceError("Marketplace-Client läuft nur auf dem Server");
  }
  if (options.config.mode === "mock") return new MockMarketplaceClient(options);
  assertLiveConfig(options.config);
  return new LiveMarketplaceClient(options);
}

class MockMarketplaceClient implements MarketplaceApi {
  private token: string | null = null;
  private readonly log: (level: LogLevel, message: string) => void;

  constructor(options: ClientOptions) {
    const logger = options.logger ?? ((level, message) => console[level](message));
    this.log = logger;
    this.config = options.config;
  }

  private readonly config: MarketplaceConfig;

  async getSessionToken(): Promise<string> {
    return this.ensureSession(true);
  }

  async completeSessionAuthentication(): Promise<string> {
    if (!this.config.mfaToken || !this.config.mfaMethodId) {
      throw new MarketplaceError("MARKETPLACE_MFA_TOKEN und MARKETPLACE_MFA_METHOD_ID fehlen");
    }
    this.token = `${MOCK_SESSION_TOKEN}-mfa`;
    return this.token;
  }

  async getMarketplaces(): Promise<MarketplaceInfo[]> {
    await this.ensureSession(false);
    return mockMarketplaces.map((item) => ({ ...item }));
  }

  async listMarketplaceServices(
    marketplaceId: string,
  ): Promise<MarketplaceServiceInfo[]> {
    await this.ensureSession(false);
    assertMockMarketplace(marketplaceId);
    return filterServices(mockServices);
  }

  async getAvailableServicesForMarketplace(
    marketplaceId: string,
    filters: AvailableServiceFilter[] = [],
  ): Promise<SimpleProductInfo[]> {
    await this.ensureSession(false);
    assertMockMarketplace(marketplaceId);
    return mockAvailableServices(filters);
  }

  async getMarketplaceServiceCharges(
    marketplaceId: string,
    filters?: ChargeFilters,
  ): Promise<MarketplaceServiceInfo[]> {
    await this.ensureSession(false);
    assertMockMarketplace(marketplaceId);
    return filterServices(mockServices, filters);
  }

  async getServiceInformation(
    marketplaceId: string,
    serviceId: string,
  ): Promise<MarketplaceServiceInfo> {
    await this.ensureSession(false);
    assertMockMarketplace(marketplaceId);
    const service = mockServices.find((item) => item.ServiceId === serviceId);
    if (!service) throw new MarketplaceError(`Service ${serviceId} fehlt im Mock`);
    return filterServices([service])[0];
  }

  async getSpecialDeal(accountId: string): Promise<SpecialDealInfo> {
    await this.ensureSession(false);
    return mockSpecialDeal(accountId);
  }

  private async ensureSession(force: boolean): Promise<string> {
    if (!force && this.token) return this.token;
    if (this.config.mockAuth === "mfa_required") {
      this.log("error", MFA_REQUIRED_MESSAGE);
      throw new MfaRequiredError(mockMfaMethods.map((method) => ({ ...method })));
    }
    this.token = MOCK_SESSION_TOKEN;
    return this.token;
  }
}

class LiveMarketplaceClient implements MarketplaceApi {
  private token: string | null = null;
  private tokenAt = 0;
  /** Nur ein aus der Antwort gelesenes sessionToken geht in den CCPSessionId-Header. */
  private headerSession = false;
  private readonly cookies = new Map<string, string>();
  private readonly secrets: string[];
  private readonly fetchImpl: typeof fetch;
  private readonly now: () => number;
  private readonly log: (level: LogLevel, message: string) => void;

  constructor(private readonly options: ClientOptions) {
    this.secrets = [
      options.config.username,
      options.config.password,
      options.config.mfaToken,
    ].filter((value) => value.length > 0);
    this.fetchImpl = options.fetchImpl ?? fetch;
    this.now = options.now ?? Date.now;
    const logger =
      options.logger ??
      ((level, message) => {
        console[level](message);
      });
    this.log = (level, message) => logger(level, this.redact(message));
  }

  async getSessionToken(): Promise<string> {
    return this.sessionToken(true);
  }

  async completeSessionAuthentication(): Promise<string> {
    const methodId = Number(this.options.config.mfaMethodId);
    if (!this.options.config.mfaToken || !Number.isInteger(methodId)) {
      throw new MarketplaceError("MARKETPLACE_MFA_TOKEN und MARKETPLACE_MFA_METHOD_ID fehlen");
    }
    const result = await this.call(
      AUTHENTICATE_PATH,
      {
        userName: this.options.config.username,
        password: this.options.config.password,
        mfaToken: this.options.config.mfaToken,
        mfaMethodId: methodId,
      },
      { token: null },
    );
    return this.storeToken(this.readAuthentication(result));
  }

  async getMarketplaces(): Promise<MarketplaceInfo[]> {
    return this.authorized(LIST_MARKETPLACES_PATH, {}, parseMarketplaces);
  }

  async listMarketplaceServices(
    marketplaceId: string,
  ): Promise<MarketplaceServiceInfo[]> {
    return this.authorized(
      "/ListMarketplaceServices",
      { marketplaceId },
      parseServices,
    );
  }

  async getAvailableServicesForMarketplace(
    marketplaceId: string,
    filters: AvailableServiceFilter[] = [],
  ): Promise<SimpleProductInfo[]> {
    return this.authorized(
      "/GetAvailableServicesForMarketplace",
      { marketplaceId, filters },
      parseSimpleProducts,
    );
  }

  async getMarketplaceServiceCharges(
    marketplaceId: string,
    filters?: ChargeFilters,
  ): Promise<MarketplaceServiceInfo[]> {
    const body: { marketplaceId: string; filters?: ChargeFilters } = {
      marketplaceId,
    };
    if (filters) body.filters = filters;
    return this.authorized("/GetMarketplaceServiceCharges", body, parseServices);
  }

  async getServiceInformation(
    marketplaceId: string,
    serviceId: string,
  ): Promise<MarketplaceServiceInfo> {
    return this.authorized(
      "/GetServiceInformation",
      { marketplaceId, serviceId },
      parseService,
    );
  }

  async getSpecialDeal(accountId: string): Promise<SpecialDealInfo> {
    return this.authorized("/GetSpecialDeal", { accountId }, parseSpecialDeal);
  }

  private async authorized<T>(
    path: string,
    body: unknown,
    parse: (text: string) => T,
  ): Promise<T> {
    await this.sessionToken(false);
    try {
      return parse((await this.call(path, body, { token: this.token })).text);
    } catch (error) {
      if (!(error instanceof MarketplaceError) || error.status !== 401) throw error;
      await this.sessionToken(true);
      return parse((await this.call(path, body, { token: this.token })).text);
    }
  }

  private async sessionToken(force: boolean): Promise<string> {
    const now = this.now();
    const stale =
      this.token !== null && now - this.tokenAt >= this.options.config.tokenTtlMs;
    if (!force && this.token && stale) {
      const alive = await this.ping(this.token);
      if (alive) {
        this.tokenAt = now;
        return this.token;
      }
      this.token = null;
    }
    if (force || !this.token) {
      const token =
        this.options.config.authMode === "legacy"
          ? await this.legacyToken()
          : await this.beginSession();
      return this.storeToken(token);
    }
    if (!this.token) throw new MarketplaceError("Keine Session");
    return this.token;
  }

  private storeToken(token: string): string {
    this.token = token;
    this.tokenAt = this.now();
    if (this.headerSession && !this.secrets.includes(token)) this.secrets.push(token);
    return token;
  }

  private async beginSession(): Promise<string> {
    const result = await this.call(
      AUTHENTICATE_PATH,
      {
        userName: this.options.config.username,
        password: this.options.config.password,
        mfaToken: null,
        mfaMethodId: null,
      },
      { token: null },
    );
    return this.readAuthentication(result);
  }

  private readAuthentication(result: CallResult): string {
    const text = result.text.trim();
    if (text.startsWith("{")) {
      const body = asRecord(parseJson(text), "Authenticate");
      const status = asString(body.status);
      if (status === "mfa_required") {
        const methods = parseMfaMethods(body.mfaMethods);
        this.log("error", MFA_REQUIRED_MESSAGE);
        throw new MfaRequiredError(methods);
      }
      const token = firstToken(body);
      if (status === "authenticated" || token) {
        if (!token) throw new MarketplaceError("Authenticate lieferte kein Token");
        this.headerSession = true;
        return token;
      }
      if (status) {
        throw new MarketplaceError("Authenticate lieferte einen unbekannten Status");
      }
    }
    const plain = parseToken(text);
    if (plain) {
      this.headerSession = true;
      return plain;
    }
    if (result.hasCookie) {
      this.headerSession = false;
      return "cookie-session";
    }
    throw new MarketplaceError("Authenticate lieferte kein Token");
  }

  private async legacyToken(): Promise<string> {
    const result = await this.call(
      "/GetSessionToken",
      {
        username: this.options.config.username,
        password: this.options.config.password,
      },
      { token: null },
    );
    const token = parseToken(result.text);
    if (!token) throw new MarketplaceError("GetSessionToken lieferte kein Token");
    this.headerSession = true;
    return token;
  }

  private async ping(token: string): Promise<boolean> {
    try {
      const result = await this.call("/PingPong", {}, { token });
      return !looksLikeXml(null, result.text);
    } catch {
      return false;
    }
  }

  private async call(
    path: string,
    body: unknown,
    options: { token: string | null },
  ): Promise<CallResult> {
    const headers = new Headers({
      "Content-Type": "application/json; charset=utf-8",
      Accept: "application/json, application/xml, text/plain",
    });
    if (options.token && this.headerSession) {
      headers.set(SESSION_HEADER, `CCPSessionId ${options.token}`);
    }
    const cookie = this.cookieHeader();
    if (cookie) headers.set("Cookie", cookie);
    let response: Response;
    try {
      response = await this.fetchImpl(`${this.options.config.baseUrl}${path}`, {
        method: "POST",
        headers,
        body: JSON.stringify(body),
      });
    } catch {
      const message = this.redact(`Marketplace ${path} ist nicht erreichbar`);
      this.log("error", message);
      throw new MarketplaceError(message);
    }
    const text = await response.text();
    const url = `${this.options.config.baseUrl}${path}`;
    if (response.status >= 400 || looksLikeXml(response.headers.get("content-type"), text)) {
      const message = this.redact(failureMessage(response.status, text, url));
      if (response.status !== 401) this.log("error", message);
      throw new MarketplaceError(message, response.status);
    }
    return { text, hasCookie: this.rememberCookies(response) };
  }

  private rememberCookies(response: Response): boolean {
    let added = false;
    for (const line of readSetCookies(response.headers)) {
      const pair = line.split(";")[0] ?? "";
      const eq = pair.indexOf("=");
      if (eq <= 0) continue;
      const name = pair.slice(0, eq).trim();
      const value = pair.slice(eq + 1).trim();
      if (!name || !value) continue;
      this.cookies.set(name, value);
      if (!this.secrets.includes(value)) this.secrets.push(value);
      added = true;
    }
    return added || this.cookies.size > 0;
  }

  private cookieHeader(): string {
    return [...this.cookies].map(([name, value]) => `${name}=${value}`).join("; ");
  }

  private redact(text: string): string {
    return redact(text, this.secrets);
  }
}

function assertMockMarketplace(marketplaceId: string): void {
  if (marketplaceId !== MOCK_MARKETPLACE_ID) {
    throw new MarketplaceError(`Mock kennt nur ${MOCK_MARKETPLACE_ID}`);
  }
}

function failureMessage(status: number, text: string, url: string): string {
  if (status === 404) return `${PATH_NOT_FOUND_MESSAGE}: ${publicUrl(url)}`;
  const auth = readAuthError(text);
  if (status === 401 && auth?.code === "authentication_failed") return AUTH_FAILED_MESSAGE;
  if (status === 403 && auth?.code === "mfa_setup_required") return MFA_SETUP_MESSAGE;
  if (status === 500 && auth?.code === "internal_error") {
    const reference = auth.referenceId ? `, referenceId: ${auth.referenceId}` : "";
    return `interner Fehler${reference}`;
  }
  if (looksLikeXml(null, text)) {
    if (/sign you in|username and password|benutzername oder passwort/i.test(text)) {
      return AUTH_FAILED_MESSAGE;
    }
    return xmlFaultMessage(text);
  }
  return `HTTP ${status}`;
}

function readAuthError(text: string): AuthErrorBody | null {
  if (looksLikeXml(null, text)) return null;
  try {
    const parsed = JSON.parse(text) as unknown;
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) return null;
    const record = parsed as Record<string, unknown>;
    if (typeof record.code !== "string") return null;
    return {
      code: record.code,
      message: typeof record.message === "string" ? record.message : undefined,
      referenceId: typeof record.referenceId === "string" ? record.referenceId : undefined,
    };
  } catch {
    return null;
  }
}

function publicUrl(url: string): string {
  try {
    const parsed = new URL(url);
    parsed.username = "";
    parsed.password = "";
    return parsed.toString();
  } catch {
    return url;
  }
}

interface CallResult {
  text: string;
  hasCookie: boolean;
}

function firstToken(body: Record<string, unknown>): string {
  for (const key of ["sessionToken", "SessionToken", "securityToken", "Token"]) {
    const token = asString(body[key]);
    if (token) return token;
  }
  return "";
}

function readSetCookies(headers: Headers): string[] {
  const withGetter = headers as Headers & { getSetCookie?: () => string[] };
  if (typeof withGetter.getSetCookie === "function") return withGetter.getSetCookie();
  const single = headers.get("set-cookie");
  return single ? [single] : [];
}

function parseMfaMethods(value: unknown): MfaMethod[] {
  if (!Array.isArray(value)) return [];
  return value.map((item) => {
    const record = asRecord(item, "mfaMethods");
    return {
      id: asNumber(record.id) ?? 0,
      type: asString(record.type),
      name: asString(record.name),
      isPrimary: record.isPrimary === true,
    };
  });
}

function parseToken(body: string): string {
  const trimmed = body.trim();
  if (!trimmed || looksLikeXml(null, trimmed)) return "";
  if (trimmed.startsWith("{") || trimmed.startsWith("[")) return "";
  if (trimmed.startsWith('"')) {
    try {
      const parsed = JSON.parse(trimmed) as unknown;
      return typeof parsed === "string" ? parsed.trim() : "";
    } catch {
      return "";
    }
  }
  return trimmed;
}

function parseMarketplaces(text: string): MarketplaceInfo[] {
  return asArray(parseJson(text), "GetMarketplaces").map(parseMarketplace);
}

function parseServices(text: string): MarketplaceServiceInfo[] {
  return asArray(parseJson(text), "Services").map(parseServiceValue);
}

function parseService(text: string): MarketplaceServiceInfo {
  return parseServiceValue(parseJson(text));
}

function parseSimpleProducts(text: string): SimpleProductInfo[] {
  return asArray(parseJson(text), "GetAvailableServicesForMarketplace").map(
    (item) => ({
      ProductName: asString(item.ProductName),
      DisplayName: asString(item.DisplayName),
      Description: asString(item.Description),
      DependencyInfo: asString(item.DependencyInfo),
    }),
  );
}

function parseSpecialDeal(text: string): SpecialDealInfo {
  const value = asRecord(parseJson(text), "GetSpecialDeal");
  return {
    AccountId: asString(value.AccountId),
    Name: asString(value.Name),
    Description: asString(value.Description),
  };
}

function parseJson(text: string): unknown {
  if (looksLikeXml(null, text)) {
    throw new MarketplaceError(xmlFaultMessage(text));
  }
  try {
    return JSON.parse(text) as unknown;
  } catch {
    throw new MarketplaceError("Marketplace-Antwort ist kein JSON");
  }
}

function parseMarketplace(value: unknown): MarketplaceInfo {
  const record = asRecord(value, "MarketplaceInfo");
  return {
    Id: asString(record.Id),
    Name: asString(record.Name),
    ServiceCount: asNumber(record.ServiceCount) ?? 0,
    PricingMode: asString(record.PricingMode),
  };
}

function parseServiceValue(value: unknown): MarketplaceServiceInfo {
  const record = asRecord(value, "MarketplaceServiceInfo");
  const charges = Array.isArray(record.Charges) ? record.Charges.map(parseCharge) : [];
  return {
    ServiceId: asString(record.ServiceId),
    DisplayName: asString(record.DisplayName),
    VendorDisplayName: asString(record.VendorDisplayName),
    Charges: charges,
  };
}

function parseCharge(value: unknown): Charge {
  const record = asRecord(value, "Charge");
  return {
    PriceableItemId: asString(record.PriceableItemId),
    PriceableItem: asString(record.PriceableItem),
    PriceableItemType: asString(record.PriceableItemType),
    ChargeType: asString(record.ChargeType),
    Currency: asString(record.Currency),
    MaterialNumber: asString(record.MaterialNumber),
    ProductNumber: asString(record.ProductNumber),
    PurchasePrice: asNumber(record.PurchasePrice),
    SuggestedRetailPrice: asNumber(record.SuggestedRetailPrice),
    CustomPrice: asNumber(record.CustomPrice),
    PreviousCustomPrice: asNumber(record.PreviousCustomPrice),
  };
}

function asArray(value: unknown, label: string): Record<string, unknown>[] {
  if (!Array.isArray(value)) {
    throw new MarketplaceError(`${label} ist keine Liste`);
  }
  return value.map((item) => asRecord(item, label));
}

function asRecord(value: unknown, label: string): Record<string, unknown> {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    throw new MarketplaceError(`${label} hat nicht die erwartete Form`);
  }
  return value as Record<string, unknown>;
}

function asString(value: unknown): string {
  if (typeof value === "string") return value;
  if (typeof value === "number" && Number.isFinite(value)) return String(value);
  return "";
}

function asNumber(value: unknown): number | null {
  if (typeof value === "number" && Number.isFinite(value)) return value;
  if (typeof value === "string" && value.trim() && Number.isFinite(Number(value))) {
    return Number(value);
  }
  return null;
}
