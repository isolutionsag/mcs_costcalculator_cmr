import { readFile } from "node:fs/promises";
import path from "node:path";
import { createMarketplaceClient } from "./client";
import { loadEnvFiles, readMarketplaceConfig } from "./config";
import { redact } from "./redact";
import { isDirectRun } from "./run";
import { FilePriceStore, type PriceStore } from "./store";
import type {
  Charge,
  ChargeFilters,
  MarketplaceServiceInfo,
  PriceField,
  PriceMapping,
  StoredPrice,
  SyncItemRef,
  SyncResult,
} from "./types";

export interface ChargeReader {
  getMarketplaceServiceCharges(
    marketplaceId: string,
    filters?: ChargeFilters,
  ): Promise<MarketplaceServiceInfo[]>;
}

/**
 * Holt Preise nur für zugeordnete Produkte und vergleicht sie mit dem Store.
 * Ist die API nicht erreichbar, bleibt der Store unverändert.
 */
export async function syncPrices(options: {
  client: ChargeReader;
  store: PriceStore;
  mappings: readonly PriceMapping[];
  marketplaceId: string;
  now?: () => Date;
}): Promise<SyncResult> {
  const runAt = (options.now ?? (() => new Date()))().toISOString();
  const previous = await options.store.read();
  if (!options.marketplaceId) {
    return {
      updated: [],
      unchanged: [],
      missing: [],
      errors: [{ productId: null, message: "MARKETPLACE_ID fehlt" }],
      runAt,
    };
  }

  const filters = filtersFor(options.mappings);
  if (!filters) {
    return {
      updated: [],
      unchanged: [],
      missing: [],
      errors: options.mappings.map((mapping) => ({
        productId: mapping.productId,
        message: "weder PriceableItemId noch ProductNumber",
      })),
      runAt,
    };
  }

  let services: MarketplaceServiceInfo[];
  try {
    services = await options.client.getMarketplaceServiceCharges(
      options.marketplaceId,
      filters,
    );
  } catch (error) {
    const message = error instanceof Error ? error.message : "Marketplace nicht erreichbar";
    return {
      updated: [],
      unchanged: [],
      missing: [],
      errors: [{ productId: null, message }],
      runAt,
    };
  }

  const next = previous.map((price) => ({ ...price }));
  const updated: SyncItemRef[] = [];
  const unchanged: SyncItemRef[] = [];
  const missing: SyncItemRef[] = [];

  for (const mapping of options.mappings) {
    const ref = {
      productId: mapping.productId,
      licenseModel: mapping.licenseModel,
      customerType: mapping.customerType,
    };
    const charge = findCharge(services, mapping);
    const price = charge ? charge[mapping.priceField] : null;
    if (!charge || price === null) {
      missing.push(ref);
      continue;
    }
    const currency = charge.Currency || "CHF";
    const index = next.findIndex((item) => samePrice(item, mapping));
    if (index === -1) {
      next.push(toStored(mapping, price, currency, runAt));
      updated.push(ref);
      continue;
    }
    if (next[index].price === price && next[index].currency === currency) {
      unchanged.push(ref);
      continue;
    }
    next[index] = {
      ...next[index],
      price,
      currency,
      source: sourceOf(mapping.priceField),
      updatedAt: runAt,
      priceField: mapping.priceField,
      productNumber: mapping.productNumber,
      priceableItemId: mapping.priceableItemId,
    };
    updated.push(ref);
  }

  await options.store.write(next);
  return { updated, unchanged, missing, errors: [], runAt };
}

export async function readMappings(
  filePath = path.resolve("data/mapping.json"),
): Promise<PriceMapping[]> {
  try {
    const text = await readFile(filePath, "utf8");
    const parsed = JSON.parse(text) as unknown;
    if (!Array.isArray(parsed)) return [];
    return parsed as PriceMapping[];
  } catch (error) {
    const missing = error instanceof Error && "code" in error && error.code === "ENOENT";
    if (missing) return [];
    throw error;
  }
}

function filtersFor(mappings: readonly PriceMapping[]): ChargeFilters | null {
  const priceableItemIds = unique(
    mappings.map((mapping) => mapping.priceableItemId).filter(isText),
  );
  const productNumbers = unique(
    mappings
      .filter((mapping) => !mapping.priceableItemId && mapping.productNumber)
      .map((mapping) => mapping.productNumber)
      .filter(isText),
  );
  if (priceableItemIds.length === 0 && productNumbers.length === 0) return null;
  return {
    ...(priceableItemIds.length > 0 ? { PriceableItemIds: priceableItemIds } : {}),
    ...(productNumbers.length > 0 ? { ProductNumbers: productNumbers } : {}),
  };
}

function findCharge(
  services: readonly MarketplaceServiceInfo[],
  mapping: PriceMapping,
): Charge | undefined {
  for (const service of services) {
    for (const charge of service.Charges) {
      if (mapping.priceableItemId && charge.PriceableItemId === mapping.priceableItemId) {
        return charge;
      }
      if (
        !mapping.priceableItemId &&
        mapping.productNumber &&
        charge.ProductNumber === mapping.productNumber
      ) {
        return charge;
      }
    }
  }
  return undefined;
}

function samePrice(price: StoredPrice, mapping: PriceMapping): boolean {
  return (
    price.productId === mapping.productId &&
    price.licenseModel === mapping.licenseModel &&
    price.customerType === mapping.customerType
  );
}

function toStored(
  mapping: PriceMapping,
  price: number,
  currency: string,
  updatedAt: string,
): StoredPrice {
  return {
    productId: mapping.productId,
    price,
    currency,
    source: sourceOf(mapping.priceField),
    updatedAt,
    licenseModel: mapping.licenseModel,
    customerType: mapping.customerType,
    priceField: mapping.priceField,
    productNumber: mapping.productNumber,
    priceableItemId: mapping.priceableItemId,
  };
}

function sourceOf(field: PriceField): string {
  return `marketplace:${field}`;
}

function unique(values: string[]): string[] {
  return [...new Set(values)];
}

function isText(value: string | undefined): value is string {
  return typeof value === "string" && value.length > 0;
}

export async function runStoredPreisabgleich(): Promise<SyncResult> {
  loadEnvFiles();
  const config = readMarketplaceConfig();
  const client = createMarketplaceClient({ config });
  return syncPrices({
    client,
    store: new FilePriceStore(),
    mappings: await readMappings(),
    marketplaceId: config.marketplaceId,
  });
}

async function main(): Promise<void> {
  const result = await runStoredPreisabgleich();
  const config = readMarketplaceConfig();
  console.log(
    [
      `updated ${result.updated.length}`,
      `unchanged ${result.unchanged.length}`,
      `missing ${result.missing.length}`,
      `errors ${result.errors.length}`,
    ].join(" | "),
  );
  for (const error of result.errors) {
    console.error(redact(error.message, [config.password, config.username]));
  }
  if (result.errors.length > 0) process.exitCode = 1;
}

if (isDirectRun(import.meta.url)) {
  main().catch((error: unknown) => {
    const message = error instanceof Error ? error.message : "Sync fehlgeschlagen";
    console.error(redact(message, []));
    process.exitCode = 1;
  });
}
