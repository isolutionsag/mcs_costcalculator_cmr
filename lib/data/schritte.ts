import type { StepDefinition } from "./types";

/**
 * Vereinfachte Schritte für den Kalkulationsablauf.
 */
export const schritte: StepDefinition[] = [
  {
    nummer: 1,
    label: "Services (WaaS)",
    sectorId: "waas",
    product: "Services",
    format: "auswahl",
    productFilter: "Services",
    nextLabel: "Lizenzen (WaaS)",
  },
  {
    nummer: 2,
    label: "Lizenzen (WaaS)",
    sectorId: "waas",
    product: "Lizenzen",
    format: "auswahl",
    productFilter: "Lizenzen",
    hasProfitNpoSwitch: true,
    nextLabel: "Addons",
  },
  {
    nummer: 3,
    label: "Addons",
    sectorId: "waas",
    product: "Addons",
    format: "auswahl",
    productFilter: "Addons",
    nextLabel: "Azure",
  },
  {
    nummer: 4,
    label: "Azure",
    sectorId: "aoaas",
    product: "Services",
    format: "auswahl",
    productFilter: "Services",
    nextLabel: "Cyber Defence Service",
  },
  {
    nummer: 5,
    label: "Cyber Defence Service",
    sectorId: "cybersecurity",
    product: "Services",
    format: "auswahl",
    productFilter: "Services",
    nextLabel: "Zusammenfassung",
  },
  {
    nummer: 6,
    label: "Zusammenfassung",
    sectorId: "alle",
    product: "Zusammenfassung",
    format: "uebersicht",
  },
];
