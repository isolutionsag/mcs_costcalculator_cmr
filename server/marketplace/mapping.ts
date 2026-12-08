import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { bausteine } from "../../lib/data/bausteine";
import { createMarketplaceClient } from "./client";
import { loadEnvFiles, readMarketplaceConfig } from "./config";
import { toCsv } from "./csv";
import { MOCK_MARKETPLACE_ID } from "./mock";
import { redact } from "./redact";
import { isDirectRun } from "./run";
import type { MarketplaceServiceInfo, PriceMapping } from "./types";

export interface AppProduct {
  id: string;
  name: string;
}

export interface MatchCandidate {
  serviceId: string;
  displayName: string;
  priceableItemId: string;
  productNumber: string;
}

export interface UniqueMatch {
  productId: string;
  productName: string;
  candidate: MatchCandidate;
}

export interface ReviewRow {
  productId: string;
  productName: string;
  reason: string;
  serviceId: string;
  displayName: string;
  priceableItemId: string;
  productNumber: string;
}

export interface MatchResult {
  unique: UniqueMatch[];
  review: ReviewRow[];
}

/** Vergleich ohne Gross-/Kleinschreibung und ohne Sonderzeichen. */
export function normalizeName(value: string): string {
  return value
    .toLocaleLowerCase("de-CH")
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .replace(/[^a-z0-9]+/gi, "");
}

export function appProducts(): AppProduct[] {
  const seen = new Set<string>();
  const products: AppProduct[] = [];
  for (const baustein of bausteine) {
    if (seen.has(baustein.id)) continue;
    seen.add(baustein.id);
    products.push({ id: baustein.id, name: baustein.name });
  }
  return products;
}

/**
 * Eindeutig nur bei genau einem Service und genau einer Charge.
 * Alles andere landet in der Review-Liste.
 */
export function proposeMatches(
  products: readonly AppProduct[],
  services: readonly MarketplaceServiceInfo[],
): MatchResult {
  const byName = new Map<string, MarketplaceServiceInfo[]>();
  for (const service of services) {
    const key = normalizeName(service.DisplayName);
    if (!key) continue;
    const group = byName.get(key) ?? [];
    group.push(service);
    byName.set(key, group);
  }

  const unique: UniqueMatch[] = [];
  const review: ReviewRow[] = [];
  for (const product of products) {
    const hits = byName.get(normalizeName(product.name)) ?? [];
    if (hits.length === 1 && hits[0].Charges.length === 1) {
      const charge = hits[0].Charges[0];
      unique.push({
        productId: product.id,
        productName: product.name,
        candidate: {
          serviceId: hits[0].ServiceId,
          displayName: hits[0].DisplayName,
          priceableItemId: charge.PriceableItemId,
          productNumber: charge.ProductNumber,
        },
      });
      continue;
    }
    if (hits.length === 0) {
      review.push(emptyReview(product, "kein Treffer"));
      continue;
    }
    const reason = hits.length > 1 ? "mehrere Treffer" : "mehrere Charges";
    for (const service of hits) {
      if (service.Charges.length === 0) {
        review.push({
          ...emptyReview(product, reason),
          serviceId: service.ServiceId,
          displayName: service.DisplayName,
        });
        continue;
      }
      for (const charge of service.Charges) {
        review.push({
          productId: product.id,
          productName: product.name,
          reason,
          serviceId: service.ServiceId,
          displayName: service.DisplayName,
          priceableItemId: charge.PriceableItemId,
          productNumber: charge.ProductNumber,
        });
      }
    }
  }
  return { unique, review };
}

export function suggestionsFromMatches(matches: readonly UniqueMatch[]): PriceMapping[] {
  return matches.map((match) => ({
    productId: match.productId,
    productNumber: match.candidate.productNumber,
    priceableItemId: match.candidate.priceableItemId,
    priceField: "SuggestedRetailPrice",
    licenseModel: "yearlyPrepaid",
    customerType: "commercial",
  }));
}

const REVIEW_HEADERS = [
  "productId",
  "productName",
  "reason",
  "serviceId",
  "displayName",
  "priceableItemId",
  "productNumber",
] as const;

async function main(): Promise<void> {
  loadEnvFiles();
  const services = await loadServices();
  const result = proposeMatches(appProducts(), services);
  const directory = path.resolve("data");
  await mkdir(directory, { recursive: true });
  await writeFile(
    path.join(directory, "mapping-suggestions.json"),
    `${JSON.stringify(suggestionsFromMatches(result.unique), null, 2)}\n`,
    "utf8",
  );
  await writeFile(
    path.join(directory, "mapping-review.csv"),
    toCsv(REVIEW_HEADERS, result.review),
    "utf8",
  );
  console.log(`Eindeutige Vorschläge: ${result.unique.length}`);
  for (const match of result.unique.slice(0, 10)) {
    console.log(
      `${match.productId} | ${match.productName} | ${match.candidate.priceableItemId}`,
    );
  }
  console.log(`Zur Prüfung: ${result.review.length}`);
}

async function loadServices(): Promise<MarketplaceServiceInfo[]> {
  const file = path.resolve("data/marketplace-charges.json");
  try {
    const text = await readFile(file, "utf8");
    const parsed = JSON.parse(text) as unknown;
    if (!Array.isArray(parsed)) throw new Error("data/marketplace-charges.json ist keine Liste");
    return parsed as MarketplaceServiceInfo[];
  } catch (error) {
    const missing = error instanceof Error && "code" in error && error.code === "ENOENT";
    if (!missing) throw error;
  }
  const config = readMarketplaceConfig();
  const marketplaceId =
    config.marketplaceId || (config.mode === "mock" ? MOCK_MARKETPLACE_ID : "");
  if (!marketplaceId) {
    throw new Error("MARKETPLACE_ID fehlt und data/marketplace-charges.json ist nicht da");
  }
  const client = createMarketplaceClient({ config });
  return client.getMarketplaceServiceCharges(marketplaceId);
}

function emptyReview(product: AppProduct, reason: string): ReviewRow {
  return {
    productId: product.id,
    productName: product.name,
    reason,
    serviceId: "",
    displayName: "",
    priceableItemId: "",
    productNumber: "",
  };
}

if (isDirectRun(import.meta.url)) {
  main().catch((error: unknown) => {
    const message = error instanceof Error ? error.message : "Abgleich fehlgeschlagen";
    console.error(redact(message, []));
    process.exitCode = 1;
  });
}
