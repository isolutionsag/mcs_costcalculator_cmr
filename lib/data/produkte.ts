/**
 * AUTO-GENERATED — nicht von Hand editieren.
 * Quelle: docs/quellen/waas/lizenzen-extrakt.json
 * Neu erzeugen: npx tsx scripts/generate-produkte.ts
 */
import type { Baustein, SectorId } from "./types";
import { isDiscountableLicense } from "./lizenz-rabatt";

export type ProductSektor = SectorId;

export type ProduktTyp =
  | "microsoftLizenz"
  | "service"
  | "addon"
  | "azureService";

export type LicenseBookingType =
  | "jaehrlichVorauszahlung"
  | "jaehrlichVerpflichtung"
  | "monatlichVerpflichtung"
  | "azureMonatlich";

export type LicensePriceBucket = Partial<
  Record<LicenseBookingType, number | null>
>;

export interface CatalogProduct {
  id: string;
  name: string;
  /** Änderbar im späteren Produktverwalter. */
  sektor: ProductSektor;
  typ: ProduktTyp;
  /** Bemerkung / ACHTUNG aus der Quelle. */
  hinweis: string;
  preisOffen: boolean;
  /** Listenpreis (Kommerziell/Default bzw. erster Buchungspreis). */
  price: number | null;
  priceNpo: number | null;
  unitLabel: string;
  /** Nur Microsoft-Lizenzen: Preismatrix Kommerziell/NPO × Buchungsart. */
  bookingPrices: {
    kommerziell: LicensePriceBucket | null;
    npo: LicensePriceBucket | null;
  } | null;
  relatedSteps: number[];
  productGroup: string;
  addonArea?: string;
  sourceId: string;
  flatPrice?: number | null;
  /** Unter dieser Menge gilt flatPrice, ab dann price × Menge. */
  minimumQuantity?: number | null;
  pricingModelSwitch?: boolean;
  pricingModel?: "pro-einheit" | "pauschal";
}

import type { ProductKategorie } from "./produkt-kategorien";
import {
  PRODUCT_KATEGORIE_LABELS,
  resolveProductKategorie,
} from "./produkt-kategorien";

/** Filter-UI der Produkte-Seite (Katalog-Kategorien). */
export type ProductLine = ProductKategorie;

export const PRODUCT_LINE_LABELS = PRODUCT_KATEGORIE_LABELS;

export const SEKTOR_LABELS: Record<ProductSektor, string> = {
  waas: "WaaS",
  aoaas: "AOaaS",
  cybersecurity: "Cybersecurity",
  weitere: "Weitere Produkte",
};

export { PRODUCT_KATEGORIE_TABS } from "./produkt-kategorien";
export type { ProductKategorie } from "./produkt-kategorien";
export { resolveProductKategorie };

export const BOOKING_TYPE_LABELS: Record<LicenseBookingType, string> = {
  jaehrlichVorauszahlung: "Jährlich Vorauszahlung",
  jaehrlichVerpflichtung: "Jährlich Verpflichtung",
  monatlichVerpflichtung: "Monatlich Verpflichtung",
  azureMonatlich: "Azure monatlich",
};

export const catalogProducts: CatalogProduct[] = [
  {
    "id": "microsoft-365-f3-mit-teams",
    "name": "Microsoft 365 F3 (mit Teams)",
    "sektor": "waas",
    "typ": "microsoftLizenz",
    "hinweis": "Wird vor allem in Kombination mit Workplace as a Service Online User verwendet",
    "preisOffen": false,
    "price": 8.1,
    "priceNpo": 2.02,
    "unitLabel": "pro User / Monat",
    "bookingPrices": {
      "kommerziell": {
        "jaehrlichVorauszahlung": 8.1,
        "jaehrlichVerpflichtung": 8.51,
        "monatlichVerpflichtung": 9.72
      },
      "npo": {
        "jaehrlichVorauszahlung": 2.02,
        "jaehrlichVerpflichtung": 2.12,
        "monatlichVerpflichtung": 2.42
      }
    },
    "relatedSteps": [
      2
    ],
    "productGroup": "Lizenzen",
    "sourceId": "microsoft-365-f3-mit-teams"
  },
  {
    "id": "microsoft-365-business-premium-mit-teams",
    "name": "Microsoft 365 Business Premium (mit Teams)",
    "sektor": "waas",
    "typ": "microsoftLizenz",
    "hinweis": "",
    "preisOffen": false,
    "price": 17.82,
    "priceNpo": 4.45,
    "unitLabel": "pro User / Monat",
    "bookingPrices": {
      "kommerziell": {
        "jaehrlichVorauszahlung": 17.82,
        "jaehrlichVerpflichtung": 18.71,
        "monatlichVerpflichtung": 21.38
      },
      "npo": {
        "jaehrlichVorauszahlung": 4.45,
        "jaehrlichVerpflichtung": 4.67,
        "monatlichVerpflichtung": 5.34
      }
    },
    "relatedSteps": [
      2
    ],
    "productGroup": "Lizenzen",
    "sourceId": "microsoft-365-business-premium-mit-teams"
  },
  {
    "id": "microsoft-365-e3-mit-teams",
    "name": "Microsoft 365 E3 (mit Teams)",
    "sektor": "waas",
    "typ": "microsoftLizenz",
    "hinweis": "",
    "preisOffen": false,
    "price": 35.32,
    "priceNpo": 8.83,
    "unitLabel": "pro User / Monat",
    "bookingPrices": {
      "kommerziell": {
        "jaehrlichVorauszahlung": 35.32,
        "jaehrlichVerpflichtung": 37.09,
        "monatlichVerpflichtung": 42.38
      },
      "npo": {
        "jaehrlichVorauszahlung": 8.83,
        "jaehrlichVerpflichtung": 9.27,
        "monatlichVerpflichtung": 10.6
      }
    },
    "relatedSteps": [
      2
    ],
    "productGroup": "Lizenzen",
    "sourceId": "microsoft-365-e3-mit-teams"
  },
  {
    "id": "microsoft-365-e5-mit-teams",
    "name": "Microsoft 365 E5 (mit Teams)",
    "sektor": "waas",
    "typ": "microsoftLizenz",
    "hinweis": "",
    "preisOffen": false,
    "price": 54.33,
    "priceNpo": 21.73,
    "unitLabel": "pro User / Monat",
    "bookingPrices": {
      "kommerziell": {
        "jaehrlichVorauszahlung": 54.33,
        "jaehrlichVerpflichtung": 57.05,
        "monatlichVerpflichtung": 65.2
      },
      "npo": {
        "jaehrlichVorauszahlung": 21.73,
        "jaehrlichVerpflichtung": 22.82,
        "monatlichVerpflichtung": 26.08
      }
    },
    "relatedSteps": [
      2
    ],
    "productGroup": "Lizenzen",
    "sourceId": "microsoft-365-e5-mit-teams"
  },
  {
    "id": "exchange-online-plan-1",
    "name": "Exchange Online Plan 1",
    "sektor": "waas",
    "typ": "microsoftLizenz",
    "hinweis": "Nur als commercial, nicht als NPO verfügbar.",
    "preisOffen": false,
    "price": 3.2,
    "priceNpo": null,
    "unitLabel": "pro User / Monat",
    "bookingPrices": {
      "kommerziell": {
        "jaehrlichVorauszahlung": 3.2,
        "jaehrlichVerpflichtung": 3.36,
        "monatlichVerpflichtung": 3.84
      },
      "npo": null
    },
    "relatedSteps": [
      2
    ],
    "productGroup": "Lizenzen",
    "sourceId": "exchange-online-plan-1"
  },
  {
    "id": "exchange-online-plan-2",
    "name": "Exchange Online Plan 2",
    "sektor": "waas",
    "typ": "microsoftLizenz",
    "hinweis": "Nur als commercial, nicht als NPO verfügbar.",
    "preisOffen": false,
    "price": 6.5,
    "priceNpo": null,
    "unitLabel": "pro User / Monat",
    "bookingPrices": {
      "kommerziell": {
        "jaehrlichVorauszahlung": 6.5,
        "jaehrlichVerpflichtung": 6.82,
        "monatlichVerpflichtung": 7.8
      },
      "npo": null
    },
    "relatedSteps": [
      2
    ],
    "productGroup": "Lizenzen",
    "sourceId": "exchange-online-plan-2"
  },
  {
    "id": "teams-phone-standard-license",
    "name": "Teams Phone Standard License",
    "sektor": "waas",
    "typ": "microsoftLizenz",
    "hinweis": "Wird für externe Telefonie benötigt (alle M365 Lizenzen ausser E5 betroffen)",
    "preisOffen": false,
    "price": 8.1,
    "priceNpo": 2.9,
    "unitLabel": "pro User / Monat",
    "bookingPrices": {
      "kommerziell": {
        "jaehrlichVorauszahlung": 8.1,
        "jaehrlichVerpflichtung": 8.51,
        "monatlichVerpflichtung": 9.72
      },
      "npo": {
        "jaehrlichVorauszahlung": 2.9,
        "jaehrlichVerpflichtung": 3.36,
        "monatlichVerpflichtung": 3.84
      }
    },
    "relatedSteps": [
      2
    ],
    "productGroup": "Lizenzen",
    "sourceId": "teams-phone-standard-license"
  },
  {
    "id": "microsoft-365-audio-conferencing",
    "name": "Microsoft 365 Audio Conferencing",
    "sektor": "waas",
    "typ": "microsoftLizenz",
    "hinweis": "",
    "preisOffen": false,
    "price": 2,
    "priceNpo": 0.81,
    "unitLabel": "pro User / Monat",
    "bookingPrices": {
      "kommerziell": {
        "jaehrlichVorauszahlung": 2,
        "jaehrlichVerpflichtung": 2.1,
        "monatlichVerpflichtung": 2.4
      },
      "npo": {
        "jaehrlichVorauszahlung": 0.81,
        "jaehrlichVerpflichtung": 0.85,
        "monatlichVerpflichtung": 0.97
      }
    },
    "relatedSteps": [
      2
    ],
    "productGroup": "Lizenzen",
    "sourceId": "microsoft-365-audio-conferencing"
  },
  {
    "id": "microsoft-copilot-for-microsoft-365",
    "name": "Microsoft Copilot for Microsoft 365",
    "sektor": "waas",
    "typ": "microsoftLizenz",
    "hinweis": "Marketplace-Standard ist Business Premium with Copilot. Weitere Varianten sind in der Kalkulation wählbar.",
    "preisOffen": false,
    "price": 25.92,
    "priceNpo": null,
    "unitLabel": "pro User / Monat",
    "bookingPrices": {
      "kommerziell": {
        "jaehrlichVorauszahlung": 25.92,
        "jaehrlichVerpflichtung": 27.22,
        "monatlichVerpflichtung": 31.1
      },
      "npo": null
    },
    "relatedSteps": [
      2
    ],
    "productGroup": "Lizenzen",
    "sourceId": "microsoft-copilot-for-microsoft-365"
  },
  {
    "id": "microsoft-365-copilot-business",
    "name": "Microsoft 365 Copilot Business",
    "sektor": "waas",
    "typ": "microsoftLizenz",
    "hinweis": "",
    "preisOffen": false,
    "price": 17,
    "priceNpo": null,
    "unitLabel": "pro User / Monat",
    "bookingPrices": {
      "kommerziell": {
        "jaehrlichVorauszahlung": 17,
        "jaehrlichVerpflichtung": 17.85,
        "monatlichVerpflichtung": 20.4
      },
      "npo": null
    },
    "relatedSteps": [
      2
    ],
    "productGroup": "Lizenzen",
    "sourceId": "microsoft-365-copilot-business"
  },
  {
    "id": "microsoft-defender-for-endpoint-p2",
    "name": "Microsoft Defender for Endpoint P2",
    "sektor": "cybersecurity",
    "typ": "microsoftLizenz",
    "hinweis": "",
    "preisOffen": false,
    "price": 4.2,
    "priceNpo": 1.68,
    "unitLabel": "pro User / Monat",
    "bookingPrices": {
      "kommerziell": {
        "jaehrlichVorauszahlung": 4.2,
        "jaehrlichVerpflichtung": 4.41,
        "monatlichVerpflichtung": 5.04
      },
      "npo": {
        "jaehrlichVorauszahlung": 1.68,
        "jaehrlichVerpflichtung": 1.76,
        "monatlichVerpflichtung": 2.02
      }
    },
    "relatedSteps": [
      7
    ],
    "productGroup": "Lizenzen",
    "sourceId": "microsoft-defender-for-endpoint-p2"
  },
  {
    "id": "microsoft-defender-for-office-365-plan-1",
    "name": "Microsoft Defender for Office 365 (Plan 1)",
    "sektor": "cybersecurity",
    "typ": "microsoftLizenz",
    "hinweis": "Ist relevant für alle SharedMailboxes damit Security analog zu BP",
    "preisOffen": false,
    "price": 1.62,
    "priceNpo": 0.65,
    "unitLabel": "pro User / Monat",
    "bookingPrices": {
      "kommerziell": {
        "jaehrlichVorauszahlung": 1.62,
        "jaehrlichVerpflichtung": 1.7,
        "monatlichVerpflichtung": 1.94
      },
      "npo": {
        "jaehrlichVorauszahlung": 0.65,
        "jaehrlichVerpflichtung": 0.68,
        "monatlichVerpflichtung": 0.78
      }
    },
    "relatedSteps": [
      7
    ],
    "productGroup": "Lizenzen",
    "sourceId": "microsoft-defender-for-office-365-plan-1"
  },
  {
    "id": "microsoft-defender-for-office-365-plan-2",
    "name": "Microsoft Defender for Office 365 (Plan 2)",
    "sektor": "cybersecurity",
    "typ": "microsoftLizenz",
    "hinweis": "Ist relevant für alle SharedMailboxes damit Security analog zu E5",
    "preisOffen": false,
    "price": 4,
    "priceNpo": 1.62,
    "unitLabel": "pro User / Monat",
    "bookingPrices": {
      "kommerziell": {
        "jaehrlichVorauszahlung": 4,
        "jaehrlichVerpflichtung": 4.2,
        "monatlichVerpflichtung": 4.8
      },
      "npo": {
        "jaehrlichVorauszahlung": 1.62,
        "jaehrlichVerpflichtung": 1.7,
        "monatlichVerpflichtung": 1.94
      }
    },
    "relatedSteps": [
      7
    ],
    "productGroup": "Lizenzen",
    "sourceId": "microsoft-defender-for-office-365-plan-2"
  },
  {
    "id": "microsoft-defender-suite-addon",
    "name": "Microsoft Defender Suite - Addon",
    "sektor": "cybersecurity",
    "typ": "microsoftLizenz",
    "hinweis": "Setzt M365 E3 voraus (Ehemals Microsoft 365 E5 Security - Addon)",
    "preisOffen": false,
    "price": 9.7,
    "priceNpo": 3.9,
    "unitLabel": "pro User / Monat",
    "bookingPrices": {
      "kommerziell": {
        "jaehrlichVorauszahlung": 9.7,
        "jaehrlichVerpflichtung": 10.19,
        "monatlichVerpflichtung": 11.64
      },
      "npo": {
        "jaehrlichVorauszahlung": 3.9,
        "jaehrlichVerpflichtung": 4.1,
        "monatlichVerpflichtung": 4.68
      }
    },
    "relatedSteps": [
      7
    ],
    "productGroup": "Lizenzen",
    "sourceId": "microsoft-defender-suite-addon"
  },
  {
    "id": "microsoft-defender-suite-for-microsoft-365-business-premium-addon",
    "name": "Microsoft Defender Suite for Microsoft 365 Business Premium - Addon",
    "sektor": "cybersecurity",
    "typ": "microsoftLizenz",
    "hinweis": "Setzt M365 BP voraus (Ehemals Microsoft 365 E5 Security - Addon)",
    "preisOffen": false,
    "price": 8.1,
    "priceNpo": 3.2,
    "unitLabel": "pro User / Monat",
    "bookingPrices": {
      "kommerziell": {
        "jaehrlichVorauszahlung": 8.1,
        "jaehrlichVerpflichtung": 8.51,
        "monatlichVerpflichtung": 9.72
      },
      "npo": {
        "jaehrlichVorauszahlung": 3.2,
        "jaehrlichVerpflichtung": 3.36,
        "monatlichVerpflichtung": 3.84
      }
    },
    "relatedSteps": [
      7
    ],
    "productGroup": "Lizenzen",
    "sourceId": "microsoft-defender-suite-for-microsoft-365-business-premium-addon"
  },
  {
    "id": "additional-sharepoint-teams-storage-gb",
    "name": "Additional Sharepoint / Teams Storage / GB",
    "sektor": "waas",
    "typ": "microsoftLizenz",
    "hinweis": "",
    "preisOffen": false,
    "price": 0.16,
    "priceNpo": 0.06,
    "unitLabel": "pro User / Monat",
    "bookingPrices": {
      "kommerziell": {
        "jaehrlichVorauszahlung": 0.16,
        "jaehrlichVerpflichtung": 0.17,
        "monatlichVerpflichtung": 0.19
      },
      "npo": {
        "jaehrlichVorauszahlung": 0.06,
        "jaehrlichVerpflichtung": 0.06,
        "monatlichVerpflichtung": 0.07
      }
    },
    "relatedSteps": [
      2
    ],
    "productGroup": "Lizenzen",
    "sourceId": "additional-sharepoint-teams-storage-gb"
  },
  {
    "id": "microsoft-defender-for-business-servers",
    "name": "Microsoft Defender for Business servers",
    "sektor": "cybersecurity",
    "typ": "microsoftLizenz",
    "hinweis": "",
    "preisOffen": false,
    "price": 2.4,
    "priceNpo": 0.97,
    "unitLabel": "pro User / Monat",
    "bookingPrices": {
      "kommerziell": {
        "jaehrlichVorauszahlung": 2.4,
        "jaehrlichVerpflichtung": 2.52,
        "monatlichVerpflichtung": 2.88
      },
      "npo": {
        "jaehrlichVorauszahlung": 0.97,
        "jaehrlichVerpflichtung": 1.02,
        "monatlichVerpflichtung": 1.16
      }
    },
    "relatedSteps": [
      7
    ],
    "productGroup": "Lizenzen",
    "sourceId": "microsoft-defender-for-business-servers"
  },
  {
    "id": "microsoft-defender-fuer-server-plan-1",
    "name": "Microsoft Defender für Server-Plan 1",
    "sektor": "cybersecurity",
    "typ": "microsoftLizenz",
    "hinweis": "Preis wird durch Azure Consumption-based abgerechnet",
    "preisOffen": false,
    "price": 3.74,
    "priceNpo": null,
    "unitLabel": "pro User / Monat",
    "bookingPrices": {
      "kommerziell": {
        "azureMonatlich": 3.74
      },
      "npo": null
    },
    "relatedSteps": [
      7
    ],
    "productGroup": "Lizenzen",
    "sourceId": "microsoft-defender-fuer-server-plan-1"
  },
  {
    "id": "microsoft-defender-fuer-server-plan-2",
    "name": "Microsoft Defender für Server-Plan 2",
    "sektor": "cybersecurity",
    "typ": "microsoftLizenz",
    "hinweis": "Preis wird durch Azure Consumption-based abgerechnet",
    "preisOffen": false,
    "price": 11.23,
    "priceNpo": null,
    "unitLabel": "pro User / Monat",
    "bookingPrices": {
      "kommerziell": {
        "azureMonatlich": 11.23
      },
      "npo": null
    },
    "relatedSteps": [
      7
    ],
    "productGroup": "Lizenzen",
    "sourceId": "microsoft-defender-fuer-server-plan-2"
  },
  {
    "id": "workplace-as-a-service",
    "name": "Workplace as a Service",
    "sektor": "waas",
    "typ": "service",
    "hinweis": "",
    "preisOffen": false,
    "price": 43,
    "priceNpo": null,
    "unitLabel": "pro Einheit / Monat",
    "bookingPrices": null,
    "relatedSteps": [
      4
    ],
    "productGroup": "Services",
    "sourceId": "workplace-as-a-service"
  },
  {
    "id": "workplace-as-a-service-bis-20-user",
    "name": "Workplace as a Service (bis 20 User)",
    "sektor": "waas",
    "typ": "service",
    "hinweis": "",
    "preisOffen": false,
    "price": 53,
    "priceNpo": null,
    "unitLabel": "pro Einheit / Monat",
    "bookingPrices": null,
    "relatedSteps": [
      4
    ],
    "productGroup": "Services",
    "sourceId": "workplace-as-a-service-bis-20-user"
  },
  {
    "id": "workplace-as-a-service-online-user-inkl-0-5-stunden-pro-user-pro-jahr",
    "name": "Workplace as a Service Online User (inkl. 0.5 Stunden pro User pro Jahr)",
    "sektor": "waas",
    "typ": "service",
    "hinweis": "Inkl. Support Level XS (0.5h pro User pro Jahr) - Als Addon für WaaS",
    "preisOffen": false,
    "price": 20,
    "priceNpo": null,
    "unitLabel": "pro Einheit / Monat",
    "bookingPrices": null,
    "relatedSteps": [
      4
    ],
    "productGroup": "Services",
    "sourceId": "workplace-as-a-service-online-user-inkl-0-5-stunden-pro-user-pro-jahr"
  },
  {
    "id": "cloud-backup-fuer-microsoft-365-unlimitierte-aufbewahrungszeit",
    "name": "Cloud Backup für Microsoft 365 (unlimitierte Aufbewahrungszeit)",
    "sektor": "waas",
    "typ": "service",
    "hinweis": "",
    "preisOffen": false,
    "price": 10,
    "priceNpo": null,
    "unitLabel": "pro Einheit / Monat",
    "bookingPrices": null,
    "relatedSteps": [
      4
    ],
    "productGroup": "Services",
    "sourceId": "cloud-backup-fuer-microsoft-365-unlimitierte-aufbewahrungszeit"
  },
  {
    "id": "cloud-backup-light-fuer-microsoft-365-3-jahre-aufbewahrungszeit",
    "name": "Cloud Backup Light für Microsoft 365 (3 Jahre Aufbewahrungszeit)",
    "sektor": "waas",
    "typ": "service",
    "hinweis": "",
    "preisOffen": false,
    "price": 7,
    "priceNpo": null,
    "unitLabel": "pro Einheit / Monat",
    "bookingPrices": null,
    "relatedSteps": [
      4
    ],
    "productGroup": "Services",
    "sourceId": "cloud-backup-light-fuer-microsoft-365-3-jahre-aufbewahrungszeit"
  },
  {
    "id": "luware-managed-service",
    "name": "Luware - Managed Service",
    "sektor": "weitere",
    "typ": "service",
    "hinweis": "",
    "preisOffen": false,
    "price": 400,
    "priceNpo": null,
    "unitLabel": "pro Einheit / Monat",
    "bookingPrices": null,
    "relatedSteps": [
      11
    ],
    "productGroup": "Services",
    "sourceId": "luware-managed-service"
  },
  {
    "id": "scepman-managed-service",
    "name": "SCEPman - Managed Service",
    "sektor": "cybersecurity",
    "typ": "service",
    "hinweis": "",
    "preisOffen": false,
    "price": 400,
    "priceNpo": null,
    "unitLabel": "pro Einheit / Monat",
    "bookingPrices": null,
    "relatedSteps": [
      8
    ],
    "productGroup": "Services",
    "sourceId": "scepman-managed-service"
  },
  {
    "id": "seppmail-7-24-pikett",
    "name": "SEPPmail 7/24 Pikett",
    "sektor": "cybersecurity",
    "typ": "service",
    "hinweis": "",
    "preisOffen": false,
    "price": 1000,
    "priceNpo": null,
    "unitLabel": "pro Einheit / Monat",
    "bookingPrices": null,
    "relatedSteps": [
      8
    ],
    "productGroup": "Services",
    "sourceId": "seppmail-7-24-pikett"
  },
  {
    "id": "seppmail-managed-service",
    "name": "SEPPmail - Managed Service",
    "sektor": "cybersecurity",
    "typ": "service",
    "hinweis": "",
    "preisOffen": false,
    "price": 500,
    "priceNpo": null,
    "unitLabel": "pro Einheit / Monat",
    "bookingPrices": null,
    "relatedSteps": [
      8
    ],
    "productGroup": "Services",
    "sourceId": "seppmail-managed-service"
  },
  {
    "id": "edr-endpoint-detection-und-response-clients",
    "name": "EDR (Endpoint Detection & Response) Clients",
    "sektor": "cybersecurity",
    "typ": "service",
    "hinweis": "ACHTUNG: benötigte Security Lizenzen müssen hinterlegt werden",
    "preisOffen": false,
    "price": 18,
    "priceNpo": null,
    "unitLabel": "pro Einheit / Monat",
    "bookingPrices": null,
    "relatedSteps": [
      8
    ],
    "productGroup": "Services",
    "sourceId": "edr-endpoint-detection-und-response-clients"
  },
  {
    "id": "edr-endpoint-detection-und-response-server",
    "name": "EDR (Endpoint Detection & Response) Server",
    "sektor": "cybersecurity",
    "typ": "service",
    "hinweis": "ACHTUNG: benötigte Security Lizenzen müssen hinterlegt werden",
    "preisOffen": false,
    "price": 18,
    "priceNpo": null,
    "unitLabel": "pro Einheit / Monat",
    "bookingPrices": null,
    "relatedSteps": [
      8
    ],
    "productGroup": "Services",
    "sourceId": "edr-endpoint-detection-und-response-server"
  },
  {
    "id": "edr-und-xdr-extended-detection-und-response-clients",
    "name": "EDR & XDR (Extended Detection & Response) Clients",
    "sektor": "cybersecurity",
    "typ": "service",
    "hinweis": "ACHTUNG: benötigte Security Lizenzen müssen hinterlegt werden",
    "preisOffen": false,
    "price": 28,
    "priceNpo": null,
    "unitLabel": "pro Einheit / Monat",
    "bookingPrices": null,
    "relatedSteps": [
      8
    ],
    "productGroup": "Services",
    "sourceId": "edr-und-xdr-extended-detection-und-response-clients"
  },
  {
    "id": "edr-und-xdr-extended-detection-und-response-server",
    "name": "EDR & XDR (Extended Detection & Response) Server",
    "sektor": "cybersecurity",
    "typ": "service",
    "hinweis": "ACHTUNG: benötigte Security Lizenzen müssen hinterlegt werden",
    "preisOffen": false,
    "price": 28,
    "priceNpo": null,
    "unitLabel": "pro Einheit / Monat",
    "bookingPrices": null,
    "relatedSteps": [
      8
    ],
    "productGroup": "Services",
    "sourceId": "edr-und-xdr-extended-detection-und-response-server"
  },
  {
    "id": "archivierung-fuer-microsoft-365-managed-service",
    "name": "Archivierung für Microsoft 365 - Managed Service",
    "sektor": "waas",
    "typ": "service",
    "hinweis": "",
    "preisOffen": false,
    "price": 500,
    "priceNpo": null,
    "unitLabel": "pro Einheit / Monat",
    "bookingPrices": null,
    "relatedSteps": [
      4
    ],
    "productGroup": "Services",
    "sourceId": "archivierung-fuer-microsoft-365-managed-service"
  },
  {
    "id": "erweiterte-oeffnungszeiten-07-00-08-00-17-00-18-00",
    "name": "Advanced Business Hours",
    "sektor": "waas",
    "typ": "service",
    "hinweis": "Erweiterte Öffnungszeiten für die entgegennahme von Anfragen",
    "preisOffen": false,
    "price": 6,
    "priceNpo": null,
    "unitLabel": "pro User / Monat",
    "bookingPrices": null,
    "relatedSteps": [
      4
    ],
    "productGroup": "Services",
    "sourceId": "erweiterte-oeffnungszeiten-07-00-08-00-17-00-18-00",
    "flatPrice": 900,
    "pricingModelSwitch": true,
    "pricingModel": "pauschal"
  },
  {
    "id": "itsm-integration-ticketbonding",
    "name": "ITSM-Integration (Ticketbonding)",
    "sektor": "waas",
    "typ": "service",
    "hinweis": "",
    "preisOffen": false,
    "price": 400,
    "priceNpo": null,
    "unitLabel": "pro Einheit / Monat",
    "bookingPrices": null,
    "relatedSteps": [
      4
    ],
    "productGroup": "Services",
    "sourceId": "itsm-integration-ticketbonding"
  },
  {
    "id": "ahead-internet-lizenz-pro-monat",
    "name": "ahead Internet Lizenz (pro Monat)",
    "sektor": "weitere",
    "typ": "addon",
    "hinweis": "Unter 50 User pauschal 400.– pro Monat, ab 50 User 8.– pro User / Monat",
    "preisOffen": false,
    "price": 8,
    "priceNpo": null,
    "unitLabel": "pro User / Monat",
    "bookingPrices": null,
    "relatedSteps": [
      12
    ],
    "productGroup": "Addons",
    "addonArea": "ahead",
    "sourceId": "ahead-internet-lizenz-pro-monat",
    "flatPrice": 400,
    "minimumQuantity": 50
  },
  {
    "id": "letsignit-lizenzen-basic",
    "name": "Letsignit Lizenzen - Basic",
    "sektor": "weitere",
    "typ": "addon",
    "hinweis": "",
    "preisOffen": false,
    "price": 1.16,
    "priceNpo": null,
    "unitLabel": "pro Einheit / Monat",
    "bookingPrices": null,
    "relatedSteps": [
      12
    ],
    "productGroup": "Addons",
    "addonArea": "letsignit",
    "sourceId": "letsignit-lizenzen-basic"
  },
  {
    "id": "letsignit-lizenzen-full",
    "name": "Letsignit Lizenzen - Full",
    "sektor": "weitere",
    "typ": "addon",
    "hinweis": "",
    "preisOffen": false,
    "price": 1.45,
    "priceNpo": null,
    "unitLabel": "pro Einheit / Monat",
    "bookingPrices": null,
    "relatedSteps": [
      12
    ],
    "productGroup": "Addons",
    "addonArea": "letsignit",
    "sourceId": "letsignit-lizenzen-full"
  },
  {
    "id": "avepoint-fly-server-global-object-migration-prepaid",
    "name": "AvePoint Fly Server Global Object Migration - Prepaid",
    "sektor": "weitere",
    "typ": "addon",
    "hinweis": "Preis Pro Monat heruntergebrochen, muss aber jährlich im Voraus bezahlt werden (6.96CHF/Jahr/Objekt). Die Objekt-Definition findet ihr im Link",
    "preisOffen": false,
    "price": 0.58,
    "priceNpo": null,
    "unitLabel": "pro Einheit / Monat",
    "bookingPrices": null,
    "relatedSteps": [
      12
    ],
    "productGroup": "Addons",
    "addonArea": "avepoint",
    "sourceId": "avepoint-fly-server-global-object-migration-prepaid"
  },
  {
    "id": "avepoint-fly-saas-global-object-migration-prepaid",
    "name": "AvePoint Fly SaaS Global Object Migration - Prepaid",
    "sektor": "weitere",
    "typ": "addon",
    "hinweis": "Preis Pro Monat heruntergebrochen, muss aber jährlich im Voraus bezahlt werden (7.20CHF/Jahr/Objekt). Die Objekt-Definition findet ihr im Link",
    "preisOffen": false,
    "price": 0.6,
    "priceNpo": null,
    "unitLabel": "pro Einheit / Monat",
    "bookingPrices": null,
    "relatedSteps": [
      12
    ],
    "productGroup": "Addons",
    "addonArea": "avepoint",
    "sourceId": "avepoint-fly-saas-global-object-migration-prepaid"
  },
  {
    "id": "avepoint-fly-server-user-based-prepaid-monthly-price-yearly-upfront-payment",
    "name": "AvePoint FLY (Server) User based - Prepaid (Monthly Price - Yearly Upfront Payment)",
    "sektor": "weitere",
    "typ": "addon",
    "hinweis": "Marketplace: Tenant to Tenant 1.87 pro User. Fly SaaS 0.60 und Fly Server 0.58 pro Objekt sind in der Kalkulation wählbar.",
    "preisOffen": false,
    "price": 1.87,
    "priceNpo": null,
    "unitLabel": "pro Einheit / Monat",
    "bookingPrices": null,
    "relatedSteps": [
      12
    ],
    "productGroup": "Addons",
    "addonArea": "avepoint",
    "sourceId": "avepoint-fly-server-user-based-prepaid-monthly-price-yearly-upfront-payment"
  },
  {
    "id": "avepoint-opus-analysis-pro-tb-pro-monat-monthly-comittment",
    "name": "AvePoint Opus Analysis (pro TB pro Monat) - monthly comittment",
    "sektor": "weitere",
    "typ": "addon",
    "hinweis": "Wird nur während der Analyse-Phase oder für allfällige erneuten Analysen benötigt. Preisgestaltung pro TB an Scans (unlimitierte Anzahl Scans - Bsp. 3.5TB wird auf 4TB lizenziert).",
    "preisOffen": false,
    "price": 10.65,
    "priceNpo": null,
    "unitLabel": "pro Einheit / Monat",
    "bookingPrices": null,
    "relatedSteps": [
      12
    ],
    "productGroup": "Addons",
    "addonArea": "avepoint",
    "sourceId": "avepoint-opus-analysis-pro-tb-pro-monat-monthly-comittment"
  },
  {
    "id": "avepoint-opus-action-and-store-pro-tb-pro-monat-monthly-comittment",
    "name": "AvePoint Opus Action and Store (pro TB pro Monat) - monthly comittment",
    "sektor": "weitere",
    "typ": "addon",
    "hinweis": "Basierend auf dem größten TB Volumen der 2 Aktionen (Löschen oder Archivieren) - - Bsp. 3.5TB wird auf 4TB lizenziert)",
    "preisOffen": false,
    "price": 63.89,
    "priceNpo": null,
    "unitLabel": "pro Einheit / Monat",
    "bookingPrices": null,
    "relatedSteps": [
      12
    ],
    "productGroup": "Addons",
    "addonArea": "avepoint",
    "sourceId": "avepoint-opus-action-and-store-pro-tb-pro-monat-monthly-comittment"
  },
  {
    "id": "cloud-backup-data-export",
    "name": "Cloud Backup - Data Export",
    "sektor": "waas",
    "typ": "addon",
    "hinweis": "Eine Einheit entspricht 1GB. (GB/1.20CHF) - Es handelt sich um einen Export der bisherigen Cloud Backups von Avepoint. Dies muss gemäss Prozess veranlasst werden bitte an Marketplace-Crew wenden",
    "preisOffen": false,
    "price": 1.2,
    "priceNpo": null,
    "unitLabel": "pro Einheit / Monat",
    "bookingPrices": null,
    "relatedSteps": [
      3
    ],
    "productGroup": "Addons",
    "addonArea": "backup",
    "sourceId": "cloud-backup-data-export"
  },
  {
    "id": "seppmail-lizenz-pro-user",
    "name": "SEPPmail Lizenz pro User",
    "sektor": "cybersecurity",
    "typ": "addon",
    "hinweis": "siehe separates Lizenz-Sheet (OC-SEPPmail.cloud)",
    "preisOffen": true,
    "price": null,
    "priceNpo": null,
    "unitLabel": "pro Einheit / Monat",
    "bookingPrices": null,
    "relatedSteps": [
      9
    ],
    "productGroup": "Addons",
    "addonArea": "seppmail",
    "sourceId": "seppmail-lizenz-pro-user"
  },
  {
    "id": "scepman-lizenzen-pro-user",
    "name": "SCEPman Lizenzen pro User",
    "sektor": "cybersecurity",
    "typ": "addon",
    "hinweis": "Offerings können durch das isolutions Marketplace-Quotation-Tool durchgeführt werden (siehe Sales-Guide). Bei Fragen/Unsicherheiten an license@isolutions.ch wenden. (NPOs haben 20% Rabatt)",
    "preisOffen": true,
    "price": null,
    "priceNpo": null,
    "unitLabel": "pro Einheit / Monat",
    "bookingPrices": null,
    "relatedSteps": [
      9
    ],
    "productGroup": "Addons",
    "addonArea": "scepman",
    "sourceId": "scepman-lizenzen-pro-user"
  },
  {
    "id": "luware-advanced-routing",
    "name": "Luware - Advanced Routing",
    "sektor": "weitere",
    "typ": "addon",
    "hinweis": "Marketplace-Staffel, Standard 1–9. Weitere Stufen sind in der Kalkulation wählbar.",
    "preisOffen": false,
    "price": 98,
    "priceNpo": null,
    "unitLabel": "pro Einheit / Monat",
    "bookingPrices": null,
    "relatedSteps": [
      12
    ],
    "productGroup": "Addons",
    "addonArea": "luware",
    "sourceId": "luware-advanced-routing"
  },
  {
    "id": "luware-enterprise-routing",
    "name": "Luware - Enterprise Routing",
    "sektor": "weitere",
    "typ": "addon",
    "hinweis": "Marketplace-Staffel, Standard 1–9. Weitere Stufen sind in der Kalkulation wählbar.",
    "preisOffen": false,
    "price": 195,
    "priceNpo": null,
    "unitLabel": "pro Einheit / Monat",
    "bookingPrices": null,
    "relatedSteps": [
      12
    ],
    "productGroup": "Addons",
    "addonArea": "luware",
    "sourceId": "luware-enterprise-routing"
  },
  {
    "id": "luware-contact-center-voice",
    "name": "Luware - Contact Center Voice",
    "sektor": "weitere",
    "typ": "addon",
    "hinweis": "Marketplace-Staffel, Standard 1–9. Weitere Stufen sind in der Kalkulation wählbar.",
    "preisOffen": false,
    "price": 110,
    "priceNpo": null,
    "unitLabel": "pro Einheit / Monat",
    "bookingPrices": null,
    "relatedSteps": [
      12
    ],
    "productGroup": "Addons",
    "addonArea": "luware",
    "sourceId": "luware-contact-center-voice"
  },
  {
    "id": "luware-contact-center-omnichannel",
    "name": "Luware - Contact Center Omnichannel",
    "sektor": "weitere",
    "typ": "addon",
    "hinweis": "Marketplace-Staffel, Standard 1–9. Weitere Stufen sind in der Kalkulation wählbar.",
    "preisOffen": false,
    "price": 136,
    "priceNpo": null,
    "unitLabel": "pro Einheit / Monat",
    "bookingPrices": null,
    "relatedSteps": [
      12
    ],
    "productGroup": "Addons",
    "addonArea": "luware",
    "sourceId": "luware-contact-center-omnichannel"
  },
  {
    "id": "luware-contact-center-omnichannel-addon-only-with-contact-center-voice",
    "name": "Luware - Contact Center Omnichannel Addon (Only with Contact Center Voice)",
    "sektor": "weitere",
    "typ": "addon",
    "hinweis": "Marketplace-Staffel, Standard 1–9. Weitere Stufen sind in der Kalkulation wählbar.",
    "preisOffen": false,
    "price": 26,
    "priceNpo": null,
    "unitLabel": "pro Einheit / Monat",
    "bookingPrices": null,
    "relatedSteps": [
      12
    ],
    "productGroup": "Addons",
    "addonArea": "luware",
    "sourceId": "luware-contact-center-omnichannel-addon-only-with-contact-center-voice"
  },
  {
    "id": "luware-attendant-console",
    "name": "Luware - Attendant Console",
    "sektor": "weitere",
    "typ": "addon",
    "hinweis": "Marketplace-Staffel, Standard 1–9. Weitere Stufen sind in der Kalkulation wählbar.",
    "preisOffen": false,
    "price": 119,
    "priceNpo": null,
    "unitLabel": "pro Einheit / Monat",
    "bookingPrices": null,
    "relatedSteps": [
      12
    ],
    "productGroup": "Addons",
    "addonArea": "luware",
    "sourceId": "luware-attendant-console"
  },
  {
    "id": "luware-interact",
    "name": "Luware - Interact",
    "sektor": "weitere",
    "typ": "addon",
    "hinweis": "Marketplace-Staffel, Standard 1–9. Weitere Stufen sind in der Kalkulation wählbar.",
    "preisOffen": false,
    "price": 45,
    "priceNpo": null,
    "unitLabel": "pro Einheit / Monat",
    "bookingPrices": null,
    "relatedSteps": [
      12
    ],
    "productGroup": "Addons",
    "addonArea": "luware",
    "sourceId": "luware-interact"
  },
  {
    "id": "asc-compliance-uc-recording",
    "name": "ASC - Microsoft Teams UC Recording",
    "sektor": "weitere",
    "typ": "addon",
    "hinweis": "Aufzeichnung von Meetings, Sprache, Video und Bildschirmfreigabe, Parallele Aufzeichnung, Individuelle Aufzeichnungs- und Archivierungsregeln Aufzeichnung auf Abruf, Individuelle Benutzerrechte und Zugriffsverwaltung Suche und Wiedergabe, Wiedergabeberechtigung, Reports, Gesprächssicherung, Geo-redundante Speicherung",
    "preisOffen": false,
    "price": 30.31,
    "priceNpo": null,
    "unitLabel": "pro Einheit / Monat",
    "bookingPrices": null,
    "relatedSteps": [
      12
    ],
    "productGroup": "Addons",
    "addonArea": "asc",
    "sourceId": "asc-compliance-uc-recording"
  },
  {
    "id": "asc-compliance-voice-recording",
    "name": "ASC - Compliance Base",
    "sektor": "weitere",
    "typ": "addon",
    "hinweis": "Aufzeichnung von Meetings, Sprache ,und Bildschirmfreigabe,Parallele Aufzeichnung,Individuelle Aufzeichnungs- und ,Archivierungsregeln,Aufzeichnung auf Abruf,Individuelle Benutzerrechte und Zugriffsverwaltung ,Suche und Wiedergabe,Wiederholungsberechtigung,Reports ,Gesprächssicherung,Geo-redundante Speicherung",
    "preisOffen": false,
    "price": 6.26,
    "priceNpo": null,
    "unitLabel": "pro Einheit / Monat",
    "bookingPrices": null,
    "relatedSteps": [
      12
    ],
    "productGroup": "Addons",
    "addonArea": "asc",
    "sourceId": "asc-compliance-voice-recording"
  },
  {
    "id": "asc-add-on-chat-recording",
    "name": "ASC - Microsoft Teams Chat Compliance Archiving",
    "sektor": "weitere",
    "typ": "addon",
    "hinweis": "Add-on zur Aufzeichnung von Chats",
    "preisOffen": false,
    "price": 4.08,
    "priceNpo": null,
    "unitLabel": "pro Einheit / Monat",
    "bookingPrices": null,
    "relatedSteps": [
      12
    ],
    "productGroup": "Addons",
    "addonArea": "asc",
    "sourceId": "asc-add-on-chat-recording"
  },
  {
    "id": "asc-storage-und-archiving-storage-500-gb-grs-area2",
    "name": "ASC - Storage & Archiving - Storage 500 GB – GRS (Area2)",
    "sektor": "weitere",
    "typ": "addon",
    "hinweis": "Zusätzliche Speicherpakete pro Kunde 500 GB für Audio oder Mehrkanal (Microsoft Azure Blockobjektspeicher, lokaler und georedundanter Speicher)Verfügbar als Hot- oder Archive-Tier-Speicher",
    "preisOffen": false,
    "price": 79.21,
    "priceNpo": null,
    "unitLabel": "pro Einheit / Monat",
    "bookingPrices": null,
    "relatedSteps": [
      12
    ],
    "productGroup": "Addons",
    "addonArea": "asc",
    "sourceId": "asc-storage-und-archiving-storage-500-gb-grs-area2"
  },
  {
    "id": "asc-storage-und-archiving-storage-500-gb-lrs-area1",
    "name": "ASC - Storage & Archiving - Storage 500 GB – LRS (Area1)",
    "sektor": "weitere",
    "typ": "addon",
    "hinweis": "Zusätzliche Speicherpakete pro Kunde 500 GB für Audio oder Mehrkanal (Microsoft Azure Blockobjektspeicher, lokaler und georedundanter Speicher)Verfügbar als Hot- oder Archive-Tier-Speicher",
    "preisOffen": false,
    "price": 35.9,
    "priceNpo": null,
    "unitLabel": "pro Einheit / Monat",
    "bookingPrices": null,
    "relatedSteps": [
      12
    ],
    "productGroup": "Addons",
    "addonArea": "asc",
    "sourceId": "asc-storage-und-archiving-storage-500-gb-lrs-area1"
  },
  {
    "id": "asc-export-storage-500-gb",
    "name": "ASC - Data Export Azure 500 GB",
    "sektor": "weitere",
    "typ": "addon",
    "hinweis": "500-GB-Pakete für den Datenexport, die Übertragung in entfernte Regionen oder in andere Abonnements",
    "preisOffen": false,
    "price": 31.58,
    "priceNpo": null,
    "unitLabel": "pro Einheit / Monat",
    "bookingPrices": null,
    "relatedSteps": [
      12
    ],
    "productGroup": "Addons",
    "addonArea": "asc",
    "sourceId": "asc-export-storage-500-gb"
  },
  {
    "id": "aoaas-basis-service-ohne-waas-pro-tenant",
    "name": "AOaaS Basis Service ohne WaaS (pro Tenant)",
    "sektor": "aoaas",
    "typ": "azureService",
    "hinweis": "Preis für AOaaS Kunden OHNE WaaS",
    "preisOffen": false,
    "price": 800,
    "priceNpo": null,
    "unitLabel": "pro Einheit / Monat",
    "bookingPrices": null,
    "relatedSteps": [
      5
    ],
    "productGroup": "Services",
    "sourceId": "aoaas-basis-service-ohne-waas-pro-tenant"
  },
  {
    "id": "aoaas-basis-service-mit-waas-pro-tenant",
    "name": "AOaaS Basis Service mit WaaS (pro Tenant)",
    "sektor": "aoaas",
    "typ": "azureService",
    "hinweis": "Marketplace: Azure Operations Basis Service, gleicher Preis wie ohne WaaS",
    "preisOffen": false,
    "price": 800,
    "priceNpo": null,
    "unitLabel": "pro Einheit / Monat",
    "bookingPrices": null,
    "relatedSteps": [
      5
    ],
    "productGroup": "Services",
    "sourceId": "aoaas-basis-service-mit-waas-pro-tenant"
  },
  {
    "id": "backup-fuer-azure-sql-managed-instance-pro-instanz",
    "name": "Backup für Azure SQL Managed Instance (pro Instanz)",
    "sektor": "aoaas",
    "typ": "azureService",
    "hinweis": "",
    "preisOffen": false,
    "price": 105,
    "priceNpo": null,
    "unitLabel": "pro Einheit / Monat",
    "bookingPrices": null,
    "relatedSteps": [
      5
    ],
    "productGroup": "Services",
    "sourceId": "backup-fuer-azure-sql-managed-instance-pro-instanz"
  },
  {
    "id": "backup-fuer-datenbanken-pro-instanz",
    "name": "Backup für Datenbanken (pro Instanz)",
    "sektor": "aoaas",
    "typ": "azureService",
    "hinweis": "",
    "preisOffen": false,
    "price": 35,
    "priceNpo": null,
    "unitLabel": "pro Einheit / Monat",
    "bookingPrices": null,
    "relatedSteps": [
      5
    ],
    "productGroup": "Services",
    "sourceId": "backup-fuer-datenbanken-pro-instanz"
  },
  {
    "id": "backup-fuer-fileshares-pro-instanz",
    "name": "Backup für Fileshares (pro Instanz)",
    "sektor": "aoaas",
    "typ": "azureService",
    "hinweis": "",
    "preisOffen": false,
    "price": 35,
    "priceNpo": null,
    "unitLabel": "pro Einheit / Monat",
    "bookingPrices": null,
    "relatedSteps": [
      5
    ],
    "productGroup": "Services",
    "sourceId": "backup-fuer-fileshares-pro-instanz"
  },
  {
    "id": "backup-fuer-blob-container-pro-instanz",
    "name": "Backup für Blob-Container (pro Instanz)",
    "sektor": "aoaas",
    "typ": "azureService",
    "hinweis": "",
    "preisOffen": false,
    "price": 35,
    "priceNpo": null,
    "unitLabel": "pro Einheit / Monat",
    "bookingPrices": null,
    "relatedSteps": [
      5
    ],
    "productGroup": "Services",
    "sourceId": "backup-fuer-blob-container-pro-instanz"
  },
  {
    "id": "backup-fuer-virtuelle-maschinen-pro-instanz",
    "name": "Backup für virtuelle Maschinen (pro Instanz)",
    "sektor": "aoaas",
    "typ": "azureService",
    "hinweis": "",
    "preisOffen": false,
    "price": 35,
    "priceNpo": null,
    "unitLabel": "pro Einheit / Monat",
    "bookingPrices": null,
    "relatedSteps": [
      5
    ],
    "productGroup": "Services",
    "sourceId": "backup-fuer-virtuelle-maschinen-pro-instanz"
  },
  {
    "id": "backup-fuer-sql-auf-virtuelle-maschine-pro-instanz",
    "name": "Backup für SQL auf virtuelle Maschine (pro Instanz)",
    "sektor": "aoaas",
    "typ": "azureService",
    "hinweis": "",
    "preisOffen": false,
    "price": 35,
    "priceNpo": null,
    "unitLabel": "pro Einheit / Monat",
    "bookingPrices": null,
    "relatedSteps": [
      5
    ],
    "productGroup": "Services",
    "sourceId": "backup-fuer-sql-auf-virtuelle-maschine-pro-instanz"
  },
  {
    "id": "update-management-fuer-virtuelle-maschinen-pro-instanz",
    "name": "Update Management für virtuelle Maschinen (pro Instanz)",
    "sektor": "aoaas",
    "typ": "azureService",
    "hinweis": "",
    "preisOffen": false,
    "price": 45,
    "priceNpo": null,
    "unitLabel": "pro Einheit / Monat",
    "bookingPrices": null,
    "relatedSteps": [
      5
    ],
    "productGroup": "Services",
    "sourceId": "update-management-fuer-virtuelle-maschinen-pro-instanz"
  },
  {
    "id": "aoaas-monitoring-fuer-app-services-pro-instanz",
    "name": "AOaaS - Monitoring für App Services (pro Instanz)",
    "sektor": "aoaas",
    "typ": "azureService",
    "hinweis": "",
    "preisOffen": false,
    "price": 35,
    "priceNpo": null,
    "unitLabel": "pro Einheit / Monat",
    "bookingPrices": null,
    "relatedSteps": [
      5
    ],
    "productGroup": "Services",
    "sourceId": "aoaas-monitoring-fuer-app-services-pro-instanz"
  },
  {
    "id": "aoaas-monitoring-fuer-datenbanken-pro-instanz",
    "name": "AOaaS - Monitoring für Datenbanken (pro Instanz)",
    "sektor": "aoaas",
    "typ": "azureService",
    "hinweis": "",
    "preisOffen": false,
    "price": 35,
    "priceNpo": null,
    "unitLabel": "pro Einheit / Monat",
    "bookingPrices": null,
    "relatedSteps": [
      5
    ],
    "productGroup": "Services",
    "sourceId": "aoaas-monitoring-fuer-datenbanken-pro-instanz"
  },
  {
    "id": "aoaas-monitoring-fuer-virtuelle-maschinen-pro-instanz",
    "name": "AOaaS - Monitoring für virtuelle Maschinen (pro Instanz)",
    "sektor": "aoaas",
    "typ": "azureService",
    "hinweis": "",
    "preisOffen": false,
    "price": 45,
    "priceNpo": null,
    "unitLabel": "pro Einheit / Monat",
    "bookingPrices": null,
    "relatedSteps": [
      5
    ],
    "productGroup": "Services",
    "sourceId": "aoaas-monitoring-fuer-virtuelle-maschinen-pro-instanz"
  },
  {
    "id": "monitoring-fuer-network-security-groups-pro-tenant",
    "name": "Monitoring für Network Security Groups (pro Tenant)",
    "sektor": "aoaas",
    "typ": "azureService",
    "hinweis": "",
    "preisOffen": false,
    "price": 90,
    "priceNpo": null,
    "unitLabel": "pro Einheit / Monat",
    "bookingPrices": null,
    "relatedSteps": [
      5
    ],
    "productGroup": "Services",
    "sourceId": "monitoring-fuer-network-security-groups-pro-tenant"
  },
  {
    "id": "monitoring-fuer-virtuelle-netzwerke-pro-tenant",
    "name": "Monitoring für virtuelle Netzwerke (pro Tenant)",
    "sektor": "aoaas",
    "typ": "azureService",
    "hinweis": "",
    "preisOffen": false,
    "price": 90,
    "priceNpo": null,
    "unitLabel": "pro Einheit / Monat",
    "bookingPrices": null,
    "relatedSteps": [
      5
    ],
    "productGroup": "Services",
    "sourceId": "monitoring-fuer-virtuelle-netzwerke-pro-tenant"
  },
  {
    "id": "monitoring-hybrid-connectivity-pro-tenant",
    "name": "Monitoring Hybrid Connectivity (pro Tenant)",
    "sektor": "aoaas",
    "typ": "azureService",
    "hinweis": "",
    "preisOffen": false,
    "price": 80,
    "priceNpo": null,
    "unitLabel": "pro Einheit / Monat",
    "bookingPrices": null,
    "relatedSteps": [
      5
    ],
    "productGroup": "Services",
    "sourceId": "monitoring-hybrid-connectivity-pro-tenant"
  },
  {
    "id": "monitoring-hybrid-identity-pro-tenant",
    "name": "Monitoring Hybrid Identity (pro Tenant)",
    "sektor": "aoaas",
    "typ": "azureService",
    "hinweis": "",
    "preisOffen": false,
    "price": 115,
    "priceNpo": null,
    "unitLabel": "pro Einheit / Monat",
    "bookingPrices": null,
    "relatedSteps": [
      5
    ],
    "productGroup": "Services",
    "sourceId": "monitoring-hybrid-identity-pro-tenant"
  },
  {
    "id": "monitoring-fuer-sql-managed-instances",
    "name": "Monitoring für SQL Managed Instances",
    "sektor": "aoaas",
    "typ": "azureService",
    "hinweis": "",
    "preisOffen": false,
    "price": 150,
    "priceNpo": null,
    "unitLabel": "pro Einheit / Monat",
    "bookingPrices": null,
    "relatedSteps": [
      5
    ],
    "productGroup": "Services",
    "sourceId": "monitoring-fuer-sql-managed-instances"
  },
  {
    "id": "benutzerdefinierte-monitoring-regeln-mit-basispaket-pro-regel",
    "name": "Benutzerdefinierte Monitoring Regeln (mit Basispaket) (pro Regel)",
    "sektor": "aoaas",
    "typ": "azureService",
    "hinweis": "",
    "preisOffen": false,
    "price": 5,
    "priceNpo": null,
    "unitLabel": "pro Einheit / Monat",
    "bookingPrices": null,
    "relatedSteps": [
      5
    ],
    "productGroup": "Services",
    "sourceId": "benutzerdefinierte-monitoring-regeln-mit-basispaket-pro-regel"
  },
  {
    "id": "azure-firewall-managed-service",
    "name": "Azure Firewall Managed Service",
    "sektor": "aoaas",
    "typ": "azureService",
    "hinweis": "",
    "preisOffen": false,
    "price": 400,
    "priceNpo": null,
    "unitLabel": "pro Einheit / Monat",
    "bookingPrices": null,
    "relatedSteps": [
      5
    ],
    "productGroup": "Services",
    "sourceId": "azure-firewall-managed-service"
  },
  {
    "id": "azure-web-application-firewall",
    "name": "Azure Web Application Firewall",
    "sektor": "aoaas",
    "typ": "azureService",
    "hinweis": "",
    "preisOffen": false,
    "price": 500,
    "priceNpo": null,
    "unitLabel": "pro Einheit / Monat",
    "bookingPrices": null,
    "relatedSteps": [
      5
    ],
    "productGroup": "Services",
    "sourceId": "azure-web-application-firewall"
  },
  {
    "id": "update-management-fuer-hybrid-identity",
    "name": "Update Management für hybrid Identity",
    "sektor": "aoaas",
    "typ": "azureService",
    "hinweis": "",
    "preisOffen": false,
    "price": 90,
    "priceNpo": null,
    "unitLabel": "pro Einheit / Monat",
    "bookingPrices": null,
    "relatedSteps": [
      5
    ],
    "productGroup": "Services",
    "sourceId": "update-management-fuer-hybrid-identity"
  },
  {
    "id": "landingzone-pro-tenant",
    "name": "Landingzone (pro Tenant)",
    "sektor": "aoaas",
    "typ": "azureService",
    "hinweis": "",
    "preisOffen": true,
    "price": null,
    "priceNpo": null,
    "unitLabel": "pro Einheit / Monat",
    "bookingPrices": null,
    "relatedSteps": [
      5
    ],
    "productGroup": "Services",
    "sourceId": "landingzone-pro-tenant"
  },
  {
    "id": "weitere-workloads-pro-tenant",
    "name": "Weitere Workloads (pro Tenant)",
    "sektor": "aoaas",
    "typ": "azureService",
    "hinweis": "",
    "preisOffen": true,
    "price": null,
    "priceNpo": null,
    "unitLabel": "pro Einheit / Monat",
    "bookingPrices": null,
    "relatedSteps": [
      5
    ],
    "productGroup": "Services",
    "sourceId": "weitere-workloads-pro-tenant"
  },
  {
    "id": "virtuellen-server-pro-tenant",
    "name": "Virtuellen Server (pro Tenant)",
    "sektor": "aoaas",
    "typ": "azureService",
    "hinweis": "",
    "preisOffen": true,
    "price": null,
    "priceNpo": null,
    "unitLabel": "pro Einheit / Monat",
    "bookingPrices": null,
    "relatedSteps": [
      5
    ],
    "productGroup": "Services",
    "sourceId": "virtuellen-server-pro-tenant"
  },
  {
    "id": "azure-virtual-desktop-for-application-virtualization-bis-99-concurrent-user-pro-single-host",
    "name": "Azure Virtual Desktop for Application Virtualization (bis 99 Concurrent User - pro Single-Host)",
    "sektor": "aoaas",
    "typ": "azureService",
    "hinweis": "",
    "preisOffen": false,
    "price": 180,
    "priceNpo": null,
    "unitLabel": "pro Einheit / Monat",
    "bookingPrices": null,
    "relatedSteps": [
      5
    ],
    "productGroup": "Services",
    "sourceId": "azure-virtual-desktop-for-application-virtualization-bis-99-concurrent-user-pro-single-host"
  },
  {
    "id": "azure-virtual-desktop-for-application-virtualization-bis-149-concurrent-user-pro-single-host",
    "name": "Azure Virtual Desktop for Application Virtualization (bis 149 Concurrent User - pro Single-Host)",
    "sektor": "aoaas",
    "typ": "azureService",
    "hinweis": "",
    "preisOffen": false,
    "price": 280,
    "priceNpo": null,
    "unitLabel": "pro Einheit / Monat",
    "bookingPrices": null,
    "relatedSteps": [
      5
    ],
    "productGroup": "Services",
    "sourceId": "azure-virtual-desktop-for-application-virtualization-bis-149-concurrent-user-pro-single-host"
  },
  {
    "id": "azure-virtual-desktop-for-application-virtualization-150-concurrent-user-single-host-oder-host-pool",
    "name": "Azure Virtual Desktop for Application Virtualization (150+ Concurrent User - Single-Host oder Host-Pool)",
    "sektor": "aoaas",
    "typ": "azureService",
    "hinweis": "",
    "preisOffen": true,
    "price": null,
    "priceNpo": null,
    "unitLabel": "pro Einheit / Monat",
    "bookingPrices": null,
    "relatedSteps": [
      5
    ],
    "productGroup": "Services",
    "sourceId": "azure-virtual-desktop-for-application-virtualization-150-concurrent-user-single-host-oder-host-pool"
  },
  {
    "id": "desktop-virtualization-windows-365-basis-service",
    "name": "Desktop Virtualization (Windows 365) - Basis Service",
    "sektor": "aoaas",
    "typ": "azureService",
    "hinweis": "",
    "preisOffen": false,
    "price": 400,
    "priceNpo": null,
    "unitLabel": "pro Einheit / Monat",
    "bookingPrices": null,
    "relatedSteps": [
      5
    ],
    "productGroup": "Services",
    "sourceId": "desktop-virtualization-windows-365-basis-service"
  },
  {
    "id": "benutzerdefinierte-monitoring-regeln-ohne-basispaket-pro-regel",
    "name": "Benutzerdefinierte Monitoring Regeln (ohne Basispaket) (pro Regel)",
    "sektor": "aoaas",
    "typ": "azureService",
    "hinweis": "",
    "preisOffen": false,
    "price": 25,
    "priceNpo": null,
    "unitLabel": "pro Einheit / Monat",
    "bookingPrices": null,
    "relatedSteps": [
      5
    ],
    "productGroup": "Services",
    "sourceId": "benutzerdefinierte-monitoring-regeln-ohne-basispaket-pro-regel"
  },
  {
    "id": "azure-landingzone-consumption-costs",
    "name": "Azure Landingzone Consumption Costs",
    "sektor": "aoaas",
    "typ": "azureService",
    "hinweis": "Betrag (CHF/Monat) gemäss Azure-Consumption-Sheet",
    "preisOffen": false,
    "price": 2893.05,
    "priceNpo": null,
    "unitLabel": "CHF / Monat",
    "bookingPrices": null,
    "relatedSteps": [
      5
    ],
    "productGroup": "Azure Consumption",
    "sourceId": "azure-landingzone-consumption-costs"
  },
  {
    "id": "vm-consumption-costs",
    "name": "VM Consumption Costs",
    "sektor": "aoaas",
    "typ": "azureService",
    "hinweis": "Betrag (CHF/Monat) gemäss Azure-Consumption-Sheet",
    "preisOffen": false,
    "price": 1114.23,
    "priceNpo": null,
    "unitLabel": "CHF / Monat",
    "bookingPrices": null,
    "relatedSteps": [
      5
    ],
    "productGroup": "Azure Consumption",
    "sourceId": "vm-consumption-costs"
  },
  {
    "id": "workload-consumption-costs",
    "name": "Workload Consumption Costs",
    "sektor": "aoaas",
    "typ": "azureService",
    "hinweis": "Betrag (CHF/Monat) gemäss Azure-Consumption-Sheet",
    "preisOffen": false,
    "price": 0,
    "priceNpo": null,
    "unitLabel": "CHF / Monat",
    "bookingPrices": null,
    "relatedSteps": [
      5
    ],
    "productGroup": "Azure Consumption",
    "sourceId": "workload-consumption-costs"
  }
];

export function countLicensePriceEntries(
  products: CatalogProduct[] = catalogProducts,
): { kommerziell: number; npo: number } {
  let kommerziell = 0;
  let npo = 0;
  for (const product of products) {
    if (product.typ !== "microsoftLizenz" || !product.bookingPrices) continue;
    if (product.bookingPrices.kommerziell) {
      kommerziell += Object.keys(product.bookingPrices.kommerziell).length;
    }
    if (product.bookingPrices.npo) {
      npo += Object.keys(product.bookingPrices.npo).length;
    }
  }
  return { kommerziell, npo };
}

export function defaultBookingType(
  product: CatalogProduct,
): LicenseBookingType | undefined {
  const bucket =
    product.bookingPrices?.kommerziell ?? product.bookingPrices?.npo;
  if (!bucket) return undefined;
  const order: LicenseBookingType[] = [
    "jaehrlichVorauszahlung",
    "jaehrlichVerpflichtung",
    "monatlichVerpflichtung",
    "azureMonatlich",
  ];
  for (const key of order) {
    if (key in bucket) return key;
  }
  return undefined;
}

export function catalogProductToBaustein(product: CatalogProduct): Baustein {
  return {
    id: product.id,
    sectorId: product.sektor,
    product: product.productGroup,
    name: product.name,
    description: product.hinweis,
    price: product.preisOffen ? null : product.price,
    priceNpo: product.preisOffen ? null : product.priceNpo,
    unitLabel: product.unitLabel,
    billing: "monatlich",
    pricingModel: product.pricingModel ?? "pro-einheit",
    flatPrice: product.flatPrice ?? null,
    minimumQuantity: product.minimumQuantity ?? null,
    pricingModelSwitch: Boolean(product.pricingModelSwitch),
    maxDiscountPercent: null,
    rabattfaehig: isDiscountableLicense(product.id),
    addonArea: product.addonArea,
    sourceId: product.sourceId,
    preisOffen: product.preisOffen,
    bookingPrices: product.bookingPrices
      ? {
          kommerziell: product.bookingPrices.kommerziell,
          npo: product.bookingPrices.npo,
        }
      : null,
    defaultBookingType: defaultBookingType(product),
  };
}

export const catalogBausteine: Baustein[] =
  catalogProducts.map(catalogProductToBaustein);
