import { bausteine } from "@/lib/data/bausteine";
import {
  AZURE_SERVICES_ORDER,
  CYBER_SERVICES_ORDER,
  WAAS_ADDONS_ORDER,
  WAAS_LIZENZEN_PROFIT_ORDER,
  WAAS_SERVICES_ORDER,
} from "@/lib/data/produkt-kategorien";
import type { Baustein, StepDefinition } from "@/lib/data/types";

export function listBausteine(): Baustein[] {
  return bausteine;
}

function pickByOrder(order: string[]): Baustein[] {
  const byId = new Map(bausteine.map((item) => [item.id, item]));
  return order
    .map((id) => byId.get(id))
    .filter((item): item is Baustein => Boolean(item));
}

/**
 * Bausteine für einen Kalkulationsschritt.
 * WaaS/Azure/Cyber folgen der Produkte-Seite (Allowlist + Reihenfolge).
 */
export function listBausteineForStepSync(
  step: StepDefinition,
  options?: { addonArea?: string },
): Baustein[] {
  if (!step.productFilter || step.sectorId === "alle") return [];

  if (step.sectorId === "waas" && step.productFilter === "Services") {
    return pickByOrder(WAAS_SERVICES_ORDER);
  }
  if (step.sectorId === "waas" && step.productFilter === "Lizenzen") {
    return pickByOrder(WAAS_LIZENZEN_PROFIT_ORDER);
  }
  if (step.sectorId === "waas" && step.productFilter === "Addons") {
    const items = pickByOrder(WAAS_ADDONS_ORDER);
    if (options?.addonArea) {
      return items.filter((item) => item.addonArea === options.addonArea);
    }
    return items;
  }
  if (step.sectorId === "aoaas" && step.productFilter === "Services") {
    return pickByOrder(AZURE_SERVICES_ORDER);
  }
  if (step.sectorId === "cybersecurity" && step.productFilter === "Services") {
    return pickByOrder(CYBER_SERVICES_ORDER);
  }

  return bausteine.filter((item) => {
    if (item.sectorId !== step.sectorId) return false;
    if (item.product !== step.productFilter) return false;
    if (options?.addonArea) return item.addonArea === options.addonArea;
    return true;
  });
}
