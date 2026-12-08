import { describe, expect, it, vi } from "vitest";
import {
  AUTH_FAILED_MESSAGE,
  AUTHENTICATE_PATH,
  LIST_MARKETPLACES_PATH,
  MFA_REQUIRED_MESSAGE,
  MFA_SETUP_MESSAGE,
  MfaRequiredError,
  PATH_NOT_FOUND_MESSAGE,
  createMarketplaceClient,
  MarketplaceError,
} from "./client";
import type { MarketplaceConfig } from "./config";
import { proposeMatches } from "./mapping";
import { mockServices } from "./mock";
import { MemoryPriceStore } from "./store";
import { syncPrices } from "./sync";
import type { MarketplaceServiceInfo, PriceMapping, StoredPrice } from "./types";

const PASSWORD = "mp-secret-value";
const TOKEN = "session-token-value";
const MFA_TOKEN = "mfa-one-time-value";

function liveConfig(overrides: Partial<MarketplaceConfig> = {}): MarketplaceConfig {
  return {
    mode: "live",
    authMode: "begin",
    baseUrl: "https://marketplace.test",
    username: "mp-user",
    password: PASSWORD,
    marketplaceId: "mp-1",
    mfaToken: "",
    mfaMethodId: "",
    mockAuth: "authenticated",
    tokenTtlMs: 60_000,
    ...overrides,
  };
}

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json" },
  });
}

describe("Marketplace-Client", () => {
  it("speichert das Token, wenn Begin authenticated liefert", async () => {
    const seen: { url: string; authenticate: string | null }[] = [];
    const client = createMarketplaceClient({
      config: liveConfig(),
      fetchImpl: async (input, init) => {
        const url = String(input);
        seen.push({ url, authenticate: new Headers(init?.headers).get("Authenticate") });
        if (url.endsWith(AUTHENTICATE_PATH)) {
          const body = JSON.parse(String(init?.body ?? "{}")) as Record<string, unknown>;
          expect(body.userName).toBe("mp-user");
          expect(body.mfaToken).toBeNull();
          expect(body).not.toHaveProperty("username");
          return jsonResponse({ status: "authenticated", sessionToken: TOKEN });
        }
        if (url.endsWith(LIST_MARKETPLACES_PATH)) {
          return jsonResponse([
            { Id: "mp-1", Name: "Live", ServiceCount: 2, PricingMode: "Standard" },
          ]);
        }
        throw new Error(`unerwartet ${url}`);
      },
    });
    const markets = await client.getMarketplaces();

    expect(markets[0]?.Name).toBe("Live");
    expect(seen[0]?.url.endsWith(AUTHENTICATE_PATH)).toBe(true);
    expect(seen[0]?.authenticate).toBeNull();
    expect(seen[1]?.authenticate).toBe(`CCPSessionId ${TOKEN}`);
    expect(seen.some((call) => call.url.endsWith("/GetSessionToken"))).toBe(false);
  });

  it("wirft MfaRequiredError, wenn Begin mfa_required liefert", async () => {
    const logs: string[] = [];
    const client = createMarketplaceClient({
      config: liveConfig(),
      logger: (_level, message) => logs.push(message),
      fetchImpl: async (input) => {
        if (String(input).endsWith(AUTHENTICATE_PATH)) {
          return jsonResponse({
            status: "mfa_required",
            mfaMethods: [{ id: 7, type: "totp", name: "App", isPrimary: true }],
          });
        }
        throw new Error("kein weiterer Aufruf");
      },
    });

    await expect(client.getSessionToken()).rejects.toMatchObject({
      name: "MfaRequiredError",
      message: MFA_REQUIRED_MESSAGE,
      methods: [{ id: 7, type: "totp", name: "App" }],
    });
    expect(logs.join("\n")).toContain(MFA_REQUIRED_MESSAGE);
    expect(logs.join("\n")).not.toContain(PASSWORD);
  });

  it("setzt das Token über CompleteSessionAuthentication", async () => {
    const seen: { url: string; authenticate: string | null; body: string }[] = [];
    const client = createMarketplaceClient({
      config: liveConfig({ mfaToken: MFA_TOKEN, mfaMethodId: "7" }),
      fetchImpl: async (input, init) => {
        const url = String(input);
        seen.push({
          url,
          authenticate: new Headers(init?.headers).get("Authenticate"),
          body: String(init?.body ?? ""),
        });
        if (url.endsWith(AUTHENTICATE_PATH)) {
          return jsonResponse({ sessionToken: TOKEN });
        }
        if (url.endsWith(LIST_MARKETPLACES_PATH)) {
          return jsonResponse([
            { Id: "mp-1", Name: "Nach MFA", ServiceCount: 1, PricingMode: "Standard" },
          ]);
        }
        throw new Error(`unerwartet ${url}`);
      },
    });

    await client.completeSessionAuthentication();
    const markets = await client.getMarketplaces();
    const complete = seen.find((call) => call.url.endsWith(AUTHENTICATE_PATH));

    expect(markets[0]?.Name).toBe("Nach MFA");
    expect(complete?.authenticate).toBeNull();
    expect(JSON.parse(complete?.body ?? "{}")).toMatchObject({
      userName: "mp-user",
      mfaToken: MFA_TOKEN,
      mfaMethodId: 7,
    });
    expect(seen.at(-1)?.authenticate).toBe(`CCPSessionId ${TOKEN}`);
    expect(seen.filter((call) => call.url.endsWith(AUTHENTICATE_PATH))).toHaveLength(1);
  });

  it("meldet 401, 403, 500 und 404 ohne Zugangsdaten", async () => {
    const cases = [
      {
        status: 401,
        body: { code: "authentication_failed", message: PASSWORD },
        expected: AUTH_FAILED_MESSAGE,
      },
      {
        status: 403,
        body: { code: "mfa_setup_required", message: PASSWORD },
        expected: MFA_SETUP_MESSAGE,
      },
      {
        status: 500,
        body: { code: "internal_error", message: PASSWORD, referenceId: "ref-55" },
        expected: "interner Fehler, referenceId: ref-55",
      },
    ];
    for (const item of cases) {
      const client = createMarketplaceClient({
        config: liveConfig(),
        fetchImpl: async () => jsonResponse(item.body, item.status),
      });
      await expect(client.getSessionToken()).rejects.toThrow(item.expected);
    }

    const client = createMarketplaceClient({
      config: liveConfig(),
      fetchImpl: async (input) => {
        expect(String(input)).toBe(`https://marketplace.test${AUTHENTICATE_PATH}`);
        return new Response("404 Not Found", { status: 404 });
      },
    });
    await expect(client.getSessionToken()).rejects.toThrow(
      `${PATH_NOT_FOUND_MESSAGE}: https://marketplace.test${AUTHENTICATE_PATH}`,
    );

    const rejected = createMarketplaceClient({
      config: liveConfig(),
      fetchImpl: async () =>
        new Response(
          `<Fault><Reason><Text xml:lang="en-US">We could not sign you in. Check your username and password and try again.</Text></Reason><Message>${PASSWORD}</Message></Fault>`,
          { status: 500, headers: { "content-type": "application/xml" } },
        ),
    });
    await expect(rejected.getSessionToken()).rejects.toThrow(AUTH_FAILED_MESSAGE);
  });

  it("meldet sich bei 401 der Datenabfrage neu an und wechselt nicht auf GetSessionToken", async () => {
    let marketCalls = 0;
    let beginCalls = 0;
    const client = createMarketplaceClient({
      config: liveConfig(),
      fetchImpl: async (input) => {
        const url = String(input);
        if (url.endsWith(AUTHENTICATE_PATH)) {
          beginCalls += 1;
          return jsonResponse({ status: "authenticated", sessionToken: TOKEN });
        }
        if (url.endsWith(LIST_MARKETPLACES_PATH)) {
          marketCalls += 1;
          if (marketCalls === 1) return jsonResponse({ code: "unauthorized" }, 401);
          return jsonResponse([
            { Id: "mp-1", Name: "Neu", ServiceCount: 1, PricingMode: "Standard" },
          ]);
        }
        throw new Error(`unerwartet ${url}`);
      },
    });
    const markets = await client.getMarketplaces();

    expect(markets[0]?.Name).toBe("Neu");
    expect(beginCalls).toBe(2);
    expect(marketCalls).toBe(2);
  });

  it("nutzt im legacy-Modus weiterhin GetSessionToken", async () => {
    const urls: string[] = [];
    const client = createMarketplaceClient({
      config: liveConfig({ authMode: "legacy" }),
      fetchImpl: async (input) => {
        const url = String(input);
        urls.push(url);
        if (url.endsWith("/GetSessionToken")) return new Response(TOKEN, { status: 200 });
        if (url.endsWith(LIST_MARKETPLACES_PATH)) {
          return jsonResponse([
            { Id: "mp-1", Name: "Legacy", ServiceCount: 1, PricingMode: "Standard" },
          ]);
        }
        throw new Error(`unerwartet ${url}`);
      },
    });
    const markets = await client.getMarketplaces();

    expect(markets[0]?.Name).toBe("Legacy");
    expect(urls.some((url) => url.endsWith("/GetSessionToken"))).toBe(true);
    expect(urls.some((url) => url.endsWith(AUTHENTICATE_PATH))).toBe(false);
  });

  it("behandelt XML im legacy-Modus als Fehler", async () => {
    const logs: string[] = [];
    const client = createMarketplaceClient({
      config: liveConfig({ authMode: "legacy" }),
      logger: (_level, message) => logs.push(message),
      fetchImpl: async (input) => {
        const url = String(input);
        if (url.endsWith("/GetSessionToken")) return new Response(TOKEN, { status: 200 });
        return new Response(`<error><Message>${PASSWORD}</Message></error>`, {
          status: 200,
          headers: { "content-type": "application/xml" },
        });
      },
    });

    await expect(client.getMarketplaces()).rejects.toBeInstanceOf(MarketplaceError);
    expect(logs.join("\n")).not.toContain(PASSWORD);
    expect(logs.join("\n")).toContain("[redacted]");
  });

  it("holt im Mock-Modus Beispiele ohne Netzwerk", async () => {
    const fetchImpl = vi.fn<typeof fetch>();
    const client = createMarketplaceClient({
      config: liveConfig({ mode: "mock" }),
      fetchImpl,
    });
    const markets = await client.getMarketplaces();
    const charges = await client.getMarketplaceServiceCharges("mp-demo", {
      PriceableItemIds: ["pi-e3"],
    });

    expect(fetchImpl).not.toHaveBeenCalled();
    expect(markets[0]).toMatchObject({
      Id: "mp-demo",
      Name: "Demo Marketplace",
      ServiceCount: 4,
      PricingMode: "Standard",
    });
    expect(charges).toHaveLength(1);
    expect(charges[0]?.Charges[0]?.PriceableItemId).toBe("pi-e3");
  });

  it("schreibt Passwort, MFA-Token und Session-Token in kein Log", async () => {
    const logs: string[] = [];
    const consoleError = vi.spyOn(console, "error").mockImplementation((message: unknown) => {
      logs.push(String(message));
    });
    const client = createMarketplaceClient({
      config: liveConfig({ mfaToken: MFA_TOKEN, mfaMethodId: "3" }),
      fetchImpl: async (input) => {
        const url = String(input);
        if (url.endsWith(AUTHENTICATE_PATH)) {
          return jsonResponse({ status: "authenticated", sessionToken: TOKEN });
        }
        return jsonResponse(
          {
            code: "internal_error",
            message: `login ${PASSWORD} token ${TOKEN} mfa ${MFA_TOKEN}`,
            referenceId: `ref-${PASSWORD}`,
          },
          500,
        );
      },
    });
    let thrown = "";
    try {
      await client.getMarketplaces();
    } catch (error) {
      thrown = error instanceof Error ? error.message : "";
    }
    consoleError.mockRestore();

    const output = `${logs.join("\n")}\n${thrown}`;
    expect(output).not.toContain(PASSWORD);
    expect(output).not.toContain(TOKEN);
    expect(output).not.toContain(MFA_TOKEN);
    expect(output).toContain("[redacted]");
  });

  it("liefert im Mock authenticated und mfa_required ohne Netzwerk", async () => {
    const fetchImpl = vi.fn<typeof fetch>();
    const ok = createMarketplaceClient({
      config: liveConfig({ mode: "mock" }),
      fetchImpl,
    });
    expect(await ok.getSessionToken()).toBe("mock-session");

    const logs: string[] = [];
    const mfa = createMarketplaceClient({
      config: liveConfig({ mode: "mock", mockAuth: "mfa_required" }),
      fetchImpl,
      logger: (_level, message) => logs.push(message),
    });
    await expect(mfa.getSessionToken()).rejects.toBeInstanceOf(MfaRequiredError);
    expect(logs.join("\n")).toContain(MFA_REQUIRED_MESSAGE);
    expect(fetchImpl).not.toHaveBeenCalled();
  });
});

describe("syncPrices", () => {
  it("unterscheidet neue, gleiche und fehlende Preise und lässt den Store bei einem Ausfall stehen", async () => {
    const store = new MemoryPriceStore();
    store.prices = [
      stored("a", 8),
      stored("b", 10),
      stored("c", 5),
    ];
    const services: MarketplaceServiceInfo[] = [
      service("a", "pi-a", 12),
      service("b", "pi-b", 10),
    ];
    const client = {
      getMarketplaceServiceCharges: async () => services,
    };
    const result = await syncPrices({
      client,
      store,
      marketplaceId: "mp-1",
      mappings: [mapping("a", "pi-a"), mapping("b", "pi-b"), mapping("c", "pi-c")],
      now: () => new Date("2026-12-07T12:00:00.000Z"),
    });

    expect(result.updated.map((item) => item.productId)).toEqual(["a"]);
    expect(result.unchanged.map((item) => item.productId)).toEqual(["b"]);
    expect(result.missing.map((item) => item.productId)).toEqual(["c"]);
    expect(store.prices.find((item) => item.productId === "a")?.price).toBe(12);
    expect(store.prices.find((item) => item.productId === "c")?.price).toBe(5);
    expect(store.writes).toBe(1);

    store.writes = 0;
    const failed = await syncPrices({
      client: {
        getMarketplaceServiceCharges: async () => {
          throw new MarketplaceError("nicht erreichbar");
        },
      },
      store,
      marketplaceId: "mp-1",
      mappings: [mapping("a", "pi-a")],
    });
    expect(failed.errors).toHaveLength(1);
    expect(failed.updated).toEqual([]);
    expect(store.writes).toBe(0);
    expect(store.prices.find((item) => item.productId === "a")?.price).toBe(12);
  });
});

describe("proposeMatches", () => {
  it("nimmt nur einen eindeutigen Namen mit einer Charge", () => {
    const result = proposeMatches(
      [
        { id: "microsoft-365-e3-mit-teams", name: "Microsoft 365 E3 (mit Teams)" },
        { id: "luware-managed-service", name: "Luware - Managed Service" },
        { id: "seppmail-managed-service", name: "SEPPmail - Managed Service" },
        { id: "unbekannt", name: "Gibt es nicht" },
      ],
      mockServices,
    );
    expect(result.unique.map((match) => match.productId)).toEqual([
      "microsoft-365-e3-mit-teams",
    ]);
    expect(result.review.map((row) => `${row.productId}:${row.reason}`)).toEqual(
      expect.arrayContaining([
        "luware-managed-service:mehrere Charges",
        "seppmail-managed-service:mehrere Treffer",
        "unbekannt:kein Treffer",
      ]),
    );
  });
});

function mapping(productId: string, priceableItemId: string): PriceMapping {
  return {
    productId,
    priceableItemId,
    priceField: "SuggestedRetailPrice",
    licenseModel: "yearlyPrepaid",
    customerType: "commercial",
  };
}

function stored(productId: string, price: number): StoredPrice {
  return {
    productId,
    price,
    currency: "CHF",
    source: "marketplace:SuggestedRetailPrice",
    updatedAt: "2026-01-01T00:00:00.000Z",
    licenseModel: "yearlyPrepaid",
    customerType: "commercial",
    priceField: "SuggestedRetailPrice",
    priceableItemId: `pi-${productId}`,
  };
}

function service(
  name: string,
  priceableItemId: string,
  price: number,
): MarketplaceServiceInfo {
  return {
    ServiceId: `svc-${name}`,
    DisplayName: name,
    VendorDisplayName: "Vendor",
    Charges: [
      {
        PriceableItemId: priceableItemId,
        PriceableItem: name,
        PriceableItemType: "License",
        ChargeType: "Recurring",
        Currency: "CHF",
        MaterialNumber: "",
        ProductNumber: `PN-${name}`,
        PurchasePrice: price,
        SuggestedRetailPrice: price,
        CustomPrice: price,
        PreviousCustomPrice: null,
      },
    ],
  };
}
