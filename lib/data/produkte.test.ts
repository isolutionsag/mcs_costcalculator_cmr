import { readFileSync } from "fs";
import { join } from "path";
import { describe, expect, it } from "vitest";
import {
  catalogProducts,
  countLicensePriceEntries,
} from "./produkte";

const source = JSON.parse(
  readFileSync(
    join(process.cwd(), "docs/quellen/waas/lizenzen-extrakt.json"),
    "utf8",
  ),
) as {
  microsoftLizenzen: Array<{
    id: string;
    kommerziell?: Record<string, number | null> | null;
    npo?: Record<string, number | null> | null;
  }>;
  services: Array<{ id: string; preis: number | null; preisOffen?: boolean }>;
  addons: Array<{ id: string; preis: number | null; preisOffen?: boolean }>;
  azureServices: Array<{
    id: string;
    preis: number | null;
    preisOffen?: boolean;
  }>;
  azureConsumption?: Array<{
    id: string;
    preis: number | null;
    preisOffen?: boolean;
  }>;
};

const EXCLUDED_SERVICE_IDS = new Set([
  "support-level-s-inkl-1-stunde-pro-user-pro-jahr",
  "support-level-m-inkl-3-stunden-pro-user-pro-jahr",
  "support-level-l-inkl-5-stunden-pro-user-pro-jahr",
  "support-level-xl-inkl-10-stunden-pro-user-pro-jahr",
]);

describe("Katalogprodukte aus lizenzen-extrakt.json", () => {
  it("lädt genau 91 Produkte (92 minus Support Level S–XL + 3 Azure Consumption)", () => {
    expect(catalogProducts).toHaveLength(91);
    expect(
      catalogProducts.some((p) => p.id.startsWith("support-level-")),
    ).toBe(false);
    expect(
      catalogProducts.some((p) => p.id === "seppmail-lizenz-pro-user"),
    ).toBe(true);
  });

  it("mappt Erweiterte Öffnungszeiten auf Advanced Business Hours mit Schalter", () => {
    const abh = catalogProducts.find(
      (p) =>
        p.id === "erweiterte-oeffnungszeiten-07-00-08-00-17-00-18-00",
    );
    expect(abh?.name).toBe("Advanced Business Hours");
    expect(abh?.pricingModelSwitch).toBe(true);
    expect(abh?.flatPrice).toBe(900);
    expect(abh?.price).toBe(6);
    expect(abh?.pricingModel).toBe("pauschal");
  });

  it("ordnet jedes Produkt einem Sektor zu", () => {
    for (const product of catalogProducts) {
      expect(["waas", "aoaas", "cybersecurity", "weitere"]).toContain(
        product.sektor,
      );
    }
  });

  it("hat 19 Microsoft-Lizenzen mit 53 kommerziellen und 39 NPO-Preisen", () => {
    const licenses = catalogProducts.filter(
      (p) => p.typ === "microsoftLizenz",
    );
    expect(licenses).toHaveLength(19);
    expect(countLicensePriceEntries(licenses)).toEqual({
      kommerziell: 53,
      npo: 39,
    });
  });

  it("weicht bei keinem Preis von der JSON ab", () => {
    const byId = new Map(catalogProducts.map((p) => [p.id, p]));

    for (const item of source.microsoftLizenzen) {
      const product = byId.get(item.id);
      expect(product).toBeTruthy();
      expect(product!.bookingPrices?.kommerziell ?? null).toEqual(
        item.kommerziell ?? null,
      );
      expect(product!.bookingPrices?.npo ?? null).toEqual(item.npo ?? null);
    }

    const consumptionIds = new Set(
      (source.azureConsumption ?? []).map((item) => item.id),
    );

    for (const item of [
      ...source.services,
      ...source.addons,
      ...source.azureServices,
      ...(source.azureConsumption ?? []),
    ]) {
      if (EXCLUDED_SERVICE_IDS.has(item.id)) {
        expect(byId.has(item.id)).toBe(false);
        continue;
      }
      const product = byId.get(item.id);
      expect(product).toBeTruthy();
      if (item.id === "erweiterte-oeffnungszeiten-07-00-08-00-17-00-18-00") {
        expect(product!.flatPrice).toBe(item.preis);
        continue;
      }
      // Azure Consumption: 0.00 ist ein gültiger Sheet-Betrag, nicht «Preis offen»
      const open = consumptionIds.has(item.id)
        ? Boolean(item.preisOffen) || item.preis == null
        : Boolean(item.preisOffen) || item.preis === 0 || item.preis == null;
      expect(product!.preisOffen).toBe(open);
      if (open) {
        expect(product!.price).toBeNull();
      } else {
        expect(product!.price).toBe(item.preis);
      }
    }
  });

  it("enthält die drei Azure-Consumption-Positionen mit Sheet-Beträgen", () => {
    expect(
      catalogProducts.find((p) => p.id === "azure-landingzone-consumption-costs"),
    ).toMatchObject({
      preisOffen: false,
      price: 2893.05,
      sektor: "aoaas",
    });
    expect(
      catalogProducts.find((p) => p.id === "vm-consumption-costs"),
    ).toMatchObject({
      preisOffen: false,
      price: 1114.23,
      sektor: "aoaas",
    });
    expect(
      catalogProducts.find((p) => p.id === "workload-consumption-costs"),
    ).toMatchObject({
      preisOffen: false,
      price: 0,
      sektor: "aoaas",
    });
  });
});
