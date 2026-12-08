import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { createMarketplaceClient, MfaRequiredError } from "./client";
import { loadEnvFiles, readMarketplaceConfig } from "./config";
import { toCsv } from "./csv";
import { MOCK_MARKETPLACE_ID } from "./mock";
import { redact } from "./redact";
import { isDirectRun } from "./run";
import type { ChargeRow, MarketplaceServiceInfo } from "./types";

const CSV_HEADERS = [
  "ServiceId",
  "DisplayName",
  "VendorDisplayName",
  "PriceableItemId",
  "PriceableItem",
  "ChargeType",
  "Currency",
  "ProductNumber",
  "MaterialNumber",
  "PurchasePrice",
  "SuggestedRetailPrice",
  "CustomPrice",
] as const;

export function flattenCharges(services: readonly MarketplaceServiceInfo[]): ChargeRow[] {
  const rows: ChargeRow[] = [];
  for (const service of services) {
    for (const charge of service.Charges) {
      rows.push({
        ServiceId: service.ServiceId,
        DisplayName: service.DisplayName,
        VendorDisplayName: service.VendorDisplayName,
        PriceableItemId: charge.PriceableItemId,
        PriceableItem: charge.PriceableItem,
        ChargeType: charge.ChargeType,
        Currency: charge.Currency,
        ProductNumber: charge.ProductNumber,
        MaterialNumber: charge.MaterialNumber,
        PurchasePrice: charge.PurchasePrice,
        SuggestedRetailPrice: charge.SuggestedRetailPrice,
        CustomPrice: charge.CustomPrice,
      });
    }
  }
  return rows;
}

export function previewLines(rows: readonly ChargeRow[], limit = 10): string[] {
  return rows.slice(0, limit).map((row) =>
    [
      row.ServiceId,
      row.DisplayName,
      row.VendorDisplayName,
      row.PriceableItemId,
      row.PriceableItem,
      row.ChargeType,
      row.Currency,
      row.ProductNumber,
      row.MaterialNumber,
      row.PurchasePrice ?? "",
      row.SuggestedRetailPrice ?? "",
      row.CustomPrice ?? "",
    ].join(" | "),
  );
}

async function main(): Promise<void> {
  loadEnvFiles();
  const config = readMarketplaceConfig();
  const client = createMarketplaceClient({ config });
  if (config.mfaToken && config.mfaMethodId) {
    await client.completeSessionAuthentication();
  }
  const marketplaces = await client.getMarketplaces();
  console.log("Marketplaces");
  for (const marketplace of marketplaces) {
    console.log(
      [
        marketplace.Id,
        marketplace.Name,
        marketplace.ServiceCount,
        marketplace.PricingMode,
      ].join(" | "),
    );
  }

  const marketplaceId =
    config.marketplaceId || (config.mode === "mock" ? MOCK_MARKETPLACE_ID : "");
  if (!marketplaceId) {
    console.log("Keine MARKETPLACE_ID, Charges nicht geladen.");
    return;
  }

  const services = await client.getMarketplaceServiceCharges(marketplaceId);
  const rows = flattenCharges(services);
  const directory = path.resolve("data");
  await mkdir(directory, { recursive: true });
  await writeFile(
    path.join(directory, "marketplace-charges.json"),
    `${JSON.stringify(services, null, 2)}\n`,
    "utf8",
  );
  await writeFile(
    path.join(directory, "marketplace-charges.csv"),
    toCsv(CSV_HEADERS, rows),
    "utf8",
  );
  console.log(`Charges: ${rows.length}`);
  for (const line of previewLines(rows)) console.log(line);
}

if (isDirectRun(import.meta.url)) {
  main().catch((error: unknown) => {
    const config = readMarketplaceConfig();
    const message = error instanceof Error ? error.message : "Marketplace-Abruf fehlgeschlagen";
    console.error(
      redact(message, [config.password, config.mfaToken, config.username]),
    );
    if (error instanceof MfaRequiredError) {
      process.exitCode = 1;
      return;
    }
    process.exitCode = 1;
  });
}
