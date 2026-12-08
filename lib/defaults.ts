import { bausteine } from "@/lib/data/bausteine";
import type { LineState } from "@/lib/data/types";

/** Startzustand der Zeilen aus Baustein-Defaults (Entscheidung Ja/Nein + Menge). */
export function createDefaultLines(): Record<string, LineState> {
  const lines: Record<string, LineState> = {};
  for (const baustein of bausteine) {
    if (
      baustein.defaultIncluded != null ||
      baustein.defaultQuantity != null ||
      baustein.defaultOptionId != null ||
      baustein.incidentSwitch
    ) {
      lines[baustein.id] = {
        included: Boolean(baustein.defaultIncluded),
        quantity: baustein.defaultQuantity ?? 1,
        discountPercent: null,
        pricingModel: baustein.pricingModelSwitch
          ? baustein.pricingModel
          : undefined,
        selectedOptionId: baustein.defaultOptionId,
        incidentManagement: baustein.incidentSwitch ? true : undefined,
      };
    }
  }
  return lines;
}

export function ensureLine(
  lines: Record<string, LineState>,
  bausteinId: string,
  fallback?: Partial<LineState>,
): LineState {
  return (
    lines[bausteinId] ?? {
      included: fallback?.included ?? false,
      quantity: fallback?.quantity ?? 1,
      discountPercent: fallback?.discountPercent ?? null,
      pricingModel: fallback?.pricingModel,
      selectedOptionId: fallback?.selectedOptionId,
      incidentManagement: fallback?.incidentManagement,
    }
  );
}
