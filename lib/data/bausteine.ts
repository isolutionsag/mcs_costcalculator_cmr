import type { Baustein } from "./types";
import { aoaasPositionenBausteine } from "./aoaas-positionen";
import { cybersecurityPositionenBausteine } from "./cybersecurity-positionen";
import { cybersecurityServicesBausteine } from "./cybersecurity-services";
import { catalogBausteine } from "./produkte";
import { applyMarketplaceOptions } from "./marketplace-optionen";
import { SEPPMAIL_LIZENZ_ADDON_ID } from "./seppmail-cloud";
import {
  waasManagementBausteine,
  waasManagementServicesBausteine,
} from "./waas-management";

function withServiceConfigurators(items: Baustein[]): Baustein[] {
  return items.map((baustein) => {
    if (baustein.id !== SEPPMAIL_LIZENZ_ADDON_ID) return baustein;
    return {
      ...baustein,
      // Container: Preis kommt aus den Pro-User-Optionen, nicht aus dem Add-on selbst
      price: 0,
      preisOffen: false,
      serviceConfigurator: "seppmail-cloud",
      description:
        "SEPPmail.cloud-Lizenzen (Partnerpreise Big Boss, vor Marge). Managed Service und 7/24 Pikett bleiben eigene Services.",
    };
  });
}

/**
 * Stammdaten-Bausteine.
 * Katalogprodukte aus lizenzen-extrakt.json + WaaS Management (NEW-WAAS)
 * + AOaaS-/Cyber-Positionen und Cyber-Staffel aus früheren Quellen.
 */
export const bausteine: Baustein[] = [
  // Schritt 1 — WaaS Management / Betrieb (NEW-WAAS, nicht aus JSON)
  ...waasManagementBausteine,

  // Katalogprodukte aus docs/quellen/waas/lizenzen-extrakt.json
  ...withServiceConfigurators(catalogBausteine).map(applyMarketplaceOptions),

  // NEW-WAAS Stundenpools (Services)
  ...waasManagementServicesBausteine,

  // AOaaS Positionen (CT-Azure, nicht in lizenzen-extrakt)
  ...aoaasPositionenBausteine,

  // Cyber Defense Staffel + Positionen (eigene Quelle)
  ...cybersecurityServicesBausteine,
  ...cybersecurityPositionenBausteine,
];
