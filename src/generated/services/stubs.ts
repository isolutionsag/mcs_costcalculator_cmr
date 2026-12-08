/**
 * Platzhalter bis Loan die Tabellen angelegt und
 * `pa app add data-source --connector dataverse --table …` ausgeführt hat.
 * Danach diese Datei durch die generierten Services ersetzen bzw. in
 * `lib/api/dataverse-services.ts` verdrahten.
 */
import type { GeneratedServices } from "@/lib/api/dataverse-services";

export const services: GeneratedServices = {
  // Nach Generierung z. B.:
  // Sektor: Cc_sektorsService,
  // Schritt: Cc_schrittsService,
  // …
};

export default services;
