/**
 * Katalog-Bereiche für die Produkte-Seite.
 * (Separat von Sektor im Kalkulationsablauf.)
 */
export type ProductKategorie =
  | "waas"
  | "azure"
  | "cybersecurity"
  | "ncc";

export const PRODUCT_KATEGORIE_LABELS: Record<
  ProductKategorie | "alle",
  string
> = {
  alle: "Alle",
  waas: "WaaS",
  azure: "Azure",
  cybersecurity: "Cybersecurity",
  ncc: "NCC",
};

export const PRODUCT_KATEGORIE_TABS: ProductKategorie[] = [
  "waas",
  "azure",
  "cybersecurity",
  "ncc",
];

/** Unterkategorien nur unter WaaS. */
export type WaasUnterkategorie = "services" | "lizenzen" | "addons";

export const WAAS_UNTERKATEGORIE_LABELS: Record<WaasUnterkategorie, string> = {
  services: "Services",
  lizenzen: "Lizenzen",
  addons: "Addons",
};

export const WAAS_UNTERKATEGORIE_TABS: WaasUnterkategorie[] = [
  "services",
  "lizenzen",
  "addons",
];

/** Eine passende Untergruppe innerhalb einer Kategorie. */
export type ProduktUntergruppe = { id: string; label: string };

/** Unterkategorien unter Azure (vorerst nur Services). */
export type AzureUnterkategorie = "services";

export const AZURE_UNTERKATEGORIE_LABELS: Record<AzureUnterkategorie, string> =
  {
    services: "Services",
  };

export const AZURE_UNTERKATEGORIE_TABS: AzureUnterkategorie[] = ["services"];

/** Azure Services → Bereiche aus dem AOaaS-Sheet. */
export const AZURE_SERVICE_UNTERGRUPPEN: ProduktUntergruppe[] = [
  { id: "basis", label: "Basis" },
  { id: "backup", label: "Backup" },
  { id: "update-management", label: "Update Management" },
  { id: "monitoring", label: "Monitoring" },
  { id: "netzwerk", label: "Netzwerk" },
  { id: "identity-datenbank", label: "Identity / Datenbank" },
  { id: "desktop", label: "Desktop" },
  { id: "auf-anfrage", label: "Auf Anfrage" },
];

export const AZURE_SERVICES_ORDER: string[] = [
  "aoaas-basis-service-ohne-waas-pro-tenant",
  "aoaas-basis-service-mit-waas-pro-tenant",
  "backup-fuer-azure-sql-managed-instance-pro-instanz",
  "backup-fuer-datenbanken-pro-instanz",
  "backup-fuer-fileshares-pro-instanz",
  "backup-fuer-blob-container-pro-instanz",
  "backup-fuer-virtuelle-maschinen-pro-instanz",
  "backup-fuer-sql-auf-virtuelle-maschine-pro-instanz",
  "update-management-fuer-virtuelle-maschinen-pro-instanz",
  "update-management-fuer-hybrid-identity",
  "aoaas-monitoring-fuer-app-services-pro-instanz",
  "aoaas-monitoring-fuer-datenbanken-pro-instanz",
  "aoaas-monitoring-fuer-virtuelle-maschinen-pro-instanz",
  "benutzerdefinierte-monitoring-regeln-mit-basispaket-pro-regel",
  "benutzerdefinierte-monitoring-regeln-ohne-basispaket-pro-regel",
  "monitoring-fuer-network-security-groups-pro-tenant",
  "monitoring-fuer-virtuelle-netzwerke-pro-tenant",
  "monitoring-hybrid-connectivity-pro-tenant",
  "azure-firewall-managed-service",
  "azure-web-application-firewall",
  "monitoring-hybrid-identity-pro-tenant",
  "monitoring-fuer-sql-managed-instances",
  "azure-virtual-desktop-for-application-virtualization-bis-99-concurrent-user-pro-single-host",
  "azure-virtual-desktop-for-application-virtualization-bis-149-concurrent-user-pro-single-host",
  "desktop-virtualization-windows-365-basis-service",
  "landingzone-pro-tenant",
  "weitere-workloads-pro-tenant",
  "virtuellen-server-pro-tenant",
  "azure-virtual-desktop-for-application-virtualization-150-concurrent-user-single-host-oder-host-pool",
];

export function resolveAzureServiceUntergruppe(productId: string): string {
  if (productId.startsWith("aoaas-basis-")) return "basis";
  if (productId.startsWith("backup-")) return "backup";
  if (productId.startsWith("update-management-")) return "update-management";
  if (
    productId.includes("monitoring") ||
    productId.startsWith("benutzerdefinierte-monitoring")
  ) {
    // Netzwerk-Monitoring sits under Netzwerk in the sheet
    if (
      productId.includes("network-security-groups") ||
      productId.includes("virtuelle-netzwerke") ||
      productId.includes("hybrid-connectivity")
    ) {
      return "netzwerk";
    }
    // Hybrid Identity + SQL MI are Identity / Datenbank in the sheet
    if (
      productId.includes("hybrid-identity") ||
      productId.includes("sql-managed-instances")
    ) {
      return "identity-datenbank";
    }
    return "monitoring";
  }
  if (
    productId.startsWith("azure-firewall") ||
    productId.startsWith("azure-web-application-firewall")
  ) {
    return "netzwerk";
  }
  if (
    productId.startsWith("azure-virtual-desktop") ||
    productId.startsWith("desktop-virtualization")
  ) {
    if (productId.includes("150-concurrent")) return "auf-anfrage";
    return "desktop";
  }
  if (
    productId.startsWith("landingzone") ||
    productId.startsWith("weitere-workloads") ||
    productId.startsWith("virtuellen-server")
  ) {
    return "auf-anfrage";
  }
  return "basis";
}

/** Unterkategorien unter Cybersecurity (vorerst nur Services). */
export type CyberUnterkategorie = "services";

export const CYBER_UNTERKATEGORIE_LABELS: Record<CyberUnterkategorie, string> =
  {
    services: "Services",
  };

export const CYBER_UNTERKATEGORIE_TABS: CyberUnterkategorie[] = ["services"];

/** Cybersecurity Services → Produktlinien. */
export const CYBER_SERVICE_UNTERGRUPPEN: ProduktUntergruppe[] = [
  { id: "cyber-defense", label: "Cyber Defense Services" },
];

export const CYBER_SERVICES_ORDER: string[] = [
  "cyber-defense-1-20",
  "cyber-defense-21-50",
  "cyber-defense-51-99",
  "cyber-defense-100-199",
  "cyber-defense-200-299",
  "cyber-defense-300-399",
  "cyber-defense-400-499",
  "cyber-defense-500-799",
  "cyber-defense-ab-800",
];

export function resolveCyberServiceUntergruppe(productId: string): string {
  if (productId.startsWith("cyber-defense-")) return "cyber-defense";
  return "cyber-defense";
}

/** Incident-Modi unter NCC. */
export type NccIncidentModus = "mit" | "ohne";

export const NCC_INCIDENT_MODUS_LABELS: Record<NccIncidentModus, string> = {
  mit: "Mit Incident Management",
  ohne: "Ohne Incident Management",
};

export const NCC_INCIDENT_MODUS_TABS: NccIncidentModus[] = ["mit", "ohne"];

/** Anzeige-Reihenfolge NCC Bausteine (Sheet). */
export const NCC_BAUSTEINE_ORDER: string[] = [
  "m365-management",
  "endpoint-management",
  "telefonie",
  "user-help-desk",
  "advanced-business-hours",
  "fsi-addon-security-level-basic",
  "fsi-addon-isae3402",
];

/** Unterkategorien nur unter WaaS → Lizenzen. */
export type LizenzModus = "profit" | "npo";

export const LIZENZ_MODUS_LABELS: Record<LizenzModus, string> = {
  profit: "Profit",
  npo: "Non Profit",
};

export const LIZENZ_MODUS_TABS: LizenzModus[] = ["profit", "npo"];

/** Anzeige-Reihenfolge WaaS Lizenzen Profit (Sheet Kommerziell). */
export const WAAS_LIZENZEN_PROFIT_ORDER: string[] = [
  "microsoft-365-f3-mit-teams",
  "microsoft-365-business-premium-mit-teams",
  "microsoft-365-e3-mit-teams",
  "microsoft-365-e5-mit-teams",
  "exchange-online-plan-1",
  "exchange-online-plan-2",
  "teams-phone-standard-license",
  "microsoft-365-audio-conferencing",
  "microsoft-copilot-for-microsoft-365",
  "microsoft-365-copilot-business",
  "microsoft-defender-for-endpoint-p2",
  "microsoft-defender-for-office-365-plan-1",
  "microsoft-defender-for-office-365-plan-2",
  "microsoft-defender-suite-addon",
  "microsoft-defender-suite-for-microsoft-365-business-premium-addon",
  "additional-sharepoint-teams-storage-gb",
  "microsoft-defender-for-business-servers",
  "microsoft-defender-fuer-server-plan-1",
  "microsoft-defender-fuer-server-plan-2",
];

/** Anzeige-Reihenfolge WaaS Lizenzen Non Profit (Sheet NPO). */
export const WAAS_LIZENZEN_NPO_ORDER: string[] = [
  "microsoft-365-f3-mit-teams",
  "microsoft-365-business-premium-mit-teams",
  "microsoft-365-e3-mit-teams",
  "microsoft-365-e5-mit-teams",
  "teams-phone-standard-license",
  "microsoft-365-audio-conferencing",
  "microsoft-copilot-for-microsoft-365",
  "microsoft-defender-for-endpoint-p2",
  "microsoft-defender-for-office-365-plan-1",
  "microsoft-defender-for-office-365-plan-2",
  "microsoft-defender-suite-addon",
  "microsoft-defender-suite-for-microsoft-365-business-premium-addon",
  "additional-sharepoint-teams-storage-gb",
  "microsoft-defender-for-business-servers",
];

/** Services → Produktlinien. */
export const SERVICE_UNTERGRUPPEN: ProduktUntergruppe[] = [
  { id: "cloud-workplace", label: "Cloud Workplace" },
  { id: "cloud-backup", label: "Cloud Backup" },
  { id: "luware", label: "Luware" },
  { id: "scepman", label: "SCEPman" },
  { id: "seppmail", label: "SEPPmail" },
  { id: "edr", label: "EDR / XDR" },
  { id: "archivierung", label: "Archivierung" },
  { id: "business-hours", label: "Business Hours" },
  { id: "itsm", label: "ITSM" },
  { id: "management", label: "Management / Stunden" },
];

export function resolveServiceUntergruppe(productId: string): string {
  if (productId.startsWith("workplace-as-a-service")) return "cloud-workplace";
  if (productId.startsWith("cloud-backup")) return "cloud-backup";
  if (productId.startsWith("luware")) return "luware";
  if (productId.startsWith("scepman")) return "scepman";
  if (productId.startsWith("seppmail")) return "seppmail";
  if (productId.startsWith("edr-")) return "edr";
  if (productId.startsWith("archivierung")) return "archivierung";
  if (productId.startsWith("erweiterte-oeffnungszeiten")) return "business-hours";
  if (productId.startsWith("itsm-")) return "itsm";
  if (productId.startsWith("waas-mgmt-")) return "management";
  return "cloud-workplace";
}

/** Lizenzen → Produktfamilien. */
export const LIZENZ_UNTERGRUPPEN: ProduktUntergruppe[] = [
  { id: "microsoft-365", label: "Microsoft 365" },
  { id: "exchange-teams", label: "Exchange / Teams" },
  { id: "copilot", label: "Copilot" },
  { id: "defender", label: "Defender" },
  { id: "storage", label: "Storage" },
];

export function resolveLizenzUntergruppe(productId: string): string {
  if (productId.startsWith("additional-sharepoint")) return "storage";
  if (productId.includes("copilot")) return "copilot";
  if (productId.includes("defender")) return "defender";
  if (
    productId.startsWith("exchange-") ||
    productId.startsWith("teams-phone") ||
    productId.includes("audio-conferencing")
  ) {
    return "exchange-teams";
  }
  return "microsoft-365";
}

/** Addons → Anbieter. */
export const ADDON_UNTERGRUPPEN: ProduktUntergruppe[] = [
  { id: "ahead", label: "ahead" },
  { id: "letsignit", label: "Letsignit" },
  { id: "avepoint", label: "AvePoint" },
  { id: "backup", label: "Cloud Backup" },
  { id: "seppmail", label: "SEPPmail" },
  { id: "scepman", label: "SCEPman" },
  { id: "luware", label: "Luware" },
  { id: "asc", label: "ASC" },
];

export function resolveAddonUntergruppe(productId: string): string {
  return resolveAddonAnbieter(productId) ?? "avepoint";
}

export function groupByUntergruppe<T extends { id: string }>(
  products: T[],
  resolve: (id: string) => string,
  defs: ProduktUntergruppe[],
): Array<{ def: ProduktUntergruppe; products: T[] }> {
  const buckets = new Map<string, T[]>();
  for (const def of defs) buckets.set(def.id, []);
  for (const product of products) {
    const key = resolve(product.id);
    const list = buckets.get(key);
    if (list) list.push(product);
    else buckets.set(key, [product]);
  }
  return defs
    .map((def) => ({ def, products: buckets.get(def.id) ?? [] }))
    .filter((group) => group.products.length > 0);
}

/** Anzeige-Reihenfolge WaaS Addons (Sheet OC-License Addons). */
export const WAAS_ADDONS_ORDER: string[] = [
  "ahead-internet-lizenz-pro-monat",
  "letsignit-lizenzen-basic",
  "letsignit-lizenzen-full",
  "avepoint-fly-server-global-object-migration-prepaid",
  "avepoint-fly-saas-global-object-migration-prepaid",
  "avepoint-fly-server-user-based-prepaid-monthly-price-yearly-upfront-payment",
  "avepoint-opus-analysis-pro-tb-pro-monat-monthly-comittment",
  "avepoint-opus-action-and-store-pro-tb-pro-monat-monthly-comittment",
  "cloud-backup-data-export",
  "seppmail-lizenz-pro-user",
  "scepman-lizenzen-pro-user",
  "luware-advanced-routing",
  "luware-enterprise-routing",
  "luware-contact-center-voice",
  "luware-contact-center-omnichannel",
  "luware-contact-center-omnichannel-addon-only-with-contact-center-voice",
  "luware-attendant-console",
  "luware-interact",
  "asc-compliance-uc-recording",
  "asc-compliance-voice-recording",
  "asc-add-on-chat-recording",
  "asc-export-storage-500-gb",
];

/**
 * Produkt-ID → WaaS-Unterkategorie (nur wenn Bereich = waas).
 */
export const PRODUCT_WAAS_UNTER_BY_ID: Partial<
  Record<string, WaasUnterkategorie>
> = {
  // Lizenzen
  "microsoft-365-f3-mit-teams": "lizenzen",
  "microsoft-365-business-premium-mit-teams": "lizenzen",
  "microsoft-365-e3-mit-teams": "lizenzen",
  "microsoft-365-e5-mit-teams": "lizenzen",
  "exchange-online-plan-1": "lizenzen",
  "exchange-online-plan-2": "lizenzen",
  "teams-phone-standard-license": "lizenzen",
  "microsoft-365-audio-conferencing": "lizenzen",
  "microsoft-copilot-for-microsoft-365": "lizenzen",
  "microsoft-365-copilot-business": "lizenzen",
  "microsoft-defender-for-endpoint-p2": "lizenzen",
  "microsoft-defender-for-office-365-plan-1": "lizenzen",
  "microsoft-defender-for-office-365-plan-2": "lizenzen",
  "microsoft-defender-suite-addon": "lizenzen",
  "microsoft-defender-suite-for-microsoft-365-business-premium-addon":
    "lizenzen",
  "additional-sharepoint-teams-storage-gb": "lizenzen",
  "microsoft-defender-for-business-servers": "lizenzen",
  "microsoft-defender-fuer-server-plan-1": "lizenzen",
  "microsoft-defender-fuer-server-plan-2": "lizenzen",

  // Addons
  "ahead-internet-lizenz-pro-monat": "addons",
  "letsignit-lizenzen-basic": "addons",
  "letsignit-lizenzen-full": "addons",
  "avepoint-fly-server-global-object-migration-prepaid": "addons",
  "avepoint-fly-saas-global-object-migration-prepaid": "addons",
  "avepoint-fly-server-user-based-prepaid-monthly-price-yearly-upfront-payment":
    "addons",
  "avepoint-opus-analysis-pro-tb-pro-monat-monthly-comittment": "addons",
  "avepoint-opus-action-and-store-pro-tb-pro-monat-monthly-comittment":
    "addons",
  "cloud-backup-data-export": "addons",
  "seppmail-lizenz-pro-user": "addons",
  "scepman-lizenzen-pro-user": "addons",
  "luware-advanced-routing": "addons",
  "luware-enterprise-routing": "addons",
  "luware-contact-center-voice": "addons",
  "luware-contact-center-omnichannel": "addons",
  "luware-contact-center-omnichannel-addon-only-with-contact-center-voice":
    "addons",
  "luware-attendant-console": "addons",
  "luware-interact": "addons",
  "asc-compliance-uc-recording": "addons",
  "asc-compliance-voice-recording": "addons",
  "asc-add-on-chat-recording": "addons",
  "asc-export-storage-500-gb": "addons",

  // Services — OC-License Services (Reihenfolge = Sheet)
  "workplace-as-a-service": "services",
  "workplace-as-a-service-bis-20-user": "services",
  "workplace-as-a-service-online-user-inkl-0-5-stunden-pro-user-pro-jahr":
    "services",
  "cloud-backup-fuer-microsoft-365-unlimitierte-aufbewahrungszeit": "services",
  "cloud-backup-light-fuer-microsoft-365-3-jahre-aufbewahrungszeit": "services",
  "luware-managed-service": "services",
  "scepman-managed-service": "services",
  "seppmail-7-24-pikett": "services",
  "seppmail-managed-service": "services",
  "edr-endpoint-detection-und-response-clients": "services",
  "edr-endpoint-detection-und-response-server": "services",
  "edr-und-xdr-extended-detection-und-response-clients": "services",
  "edr-und-xdr-extended-detection-und-response-server": "services",
  "archivierung-fuer-microsoft-365-managed-service": "services",
  "itsm-integration-ticketbonding": "services",
};

/** Anzeige-Reihenfolge WaaS Services (Sheet). */
export const WAAS_SERVICES_ORDER: string[] = [
  "workplace-as-a-service",
  "workplace-as-a-service-bis-20-user",
  "workplace-as-a-service-online-user-inkl-0-5-stunden-pro-user-pro-jahr",
  "cloud-backup-fuer-microsoft-365-unlimitierte-aufbewahrungszeit",
  "cloud-backup-light-fuer-microsoft-365-3-jahre-aufbewahrungszeit",
  "luware-managed-service",
  "scepman-managed-service",
  "seppmail-7-24-pikett",
  "seppmail-managed-service",
  "edr-endpoint-detection-und-response-clients",
  "edr-endpoint-detection-und-response-server",
  "edr-und-xdr-extended-detection-und-response-clients",
  "edr-und-xdr-extended-detection-und-response-server",
  "archivierung-fuer-microsoft-365-managed-service",
  "itsm-integration-ticketbonding",
];

export function resolveWaasUnterkategorie(
  productId: string,
): WaasUnterkategorie | null {
  return PRODUCT_WAAS_UNTER_BY_ID[productId] ?? null;
}

/**
 * Produkt-ID → Bereich.
 * Wird aus den Listen pro Kategorie befüllt.
 */
export const PRODUCT_KATEGORIE_BY_ID: Partial<
  Record<string, ProductKategorie>
> = {
  // Lizenzen (Profit/NPO) — Kommerziell-Sheet OC-License
  "microsoft-365-f3-mit-teams": "waas",
  "microsoft-365-business-premium-mit-teams": "waas",
  "microsoft-365-e3-mit-teams": "waas",
  "microsoft-365-e5-mit-teams": "waas",
  "exchange-online-plan-1": "waas",
  "exchange-online-plan-2": "waas",
  "teams-phone-standard-license": "waas",
  "microsoft-365-audio-conferencing": "waas",
  "microsoft-copilot-for-microsoft-365": "waas",
  "microsoft-365-copilot-business": "waas",
  "microsoft-defender-for-endpoint-p2": "waas",
  "microsoft-defender-for-office-365-plan-1": "waas",
  "microsoft-defender-for-office-365-plan-2": "waas",
  "microsoft-defender-suite-addon": "waas",
  "microsoft-defender-suite-for-microsoft-365-business-premium-addon":
    "waas",
  "additional-sharepoint-teams-storage-gb": "waas",
  "microsoft-defender-for-business-servers": "waas",
  "microsoft-defender-fuer-server-plan-1": "waas",
  "microsoft-defender-fuer-server-plan-2": "waas",

  // Addons — OC-License Addons (Anbieter farblich in der UI)
  "ahead-internet-lizenz-pro-monat": "waas",
  "letsignit-lizenzen-basic": "waas",
  "letsignit-lizenzen-full": "waas",
  "avepoint-fly-server-global-object-migration-prepaid": "waas",
  "avepoint-fly-saas-global-object-migration-prepaid": "waas",
  "avepoint-fly-server-user-based-prepaid-monthly-price-yearly-upfront-payment":
    "waas",
  "avepoint-opus-analysis-pro-tb-pro-monat-monthly-comittment": "waas",
  "avepoint-opus-action-and-store-pro-tb-pro-monat-monthly-comittment":
    "waas",
  "cloud-backup-data-export": "waas",
  "seppmail-lizenz-pro-user": "waas",
  "scepman-lizenzen-pro-user": "waas",
  "luware-advanced-routing": "waas",
  "luware-enterprise-routing": "waas",
  "luware-contact-center-voice": "waas",
  "luware-contact-center-omnichannel": "waas",
  "luware-contact-center-omnichannel-addon-only-with-contact-center-voice":
    "waas",
  "luware-attendant-console": "waas",
  "luware-interact": "waas",
  "asc-compliance-uc-recording": "waas",
  "asc-compliance-voice-recording": "waas",
  "asc-add-on-chat-recording": "waas",
  "asc-export-storage-500-gb": "waas",

  // Services — OC-License Services (Support Level S–XL entfallen)
  "workplace-as-a-service": "waas",
  "workplace-as-a-service-bis-20-user": "waas",
  "workplace-as-a-service-online-user-inkl-0-5-stunden-pro-user-pro-jahr":
    "waas",
  "cloud-backup-fuer-microsoft-365-unlimitierte-aufbewahrungszeit": "waas",
  "cloud-backup-light-fuer-microsoft-365-3-jahre-aufbewahrungszeit": "waas",
  "luware-managed-service": "waas",
  "scepman-managed-service": "waas",
  "seppmail-7-24-pikett": "waas",
  "seppmail-managed-service": "waas",
  "edr-endpoint-detection-und-response-clients": "waas",
  "edr-endpoint-detection-und-response-server": "waas",
  "edr-und-xdr-extended-detection-und-response-clients": "waas",
  "edr-und-xdr-extended-detection-und-response-server": "waas",
  "archivierung-fuer-microsoft-365-managed-service": "waas",
  "itsm-integration-ticketbonding": "waas",

  // Azure AOaaS — OC-License AOaaS
  "aoaas-basis-service-ohne-waas-pro-tenant": "azure",
  "aoaas-basis-service-mit-waas-pro-tenant": "azure",
  "backup-fuer-azure-sql-managed-instance-pro-instanz": "azure",
  "backup-fuer-datenbanken-pro-instanz": "azure",
  "backup-fuer-fileshares-pro-instanz": "azure",
  "backup-fuer-blob-container-pro-instanz": "azure",
  "backup-fuer-virtuelle-maschinen-pro-instanz": "azure",
  "backup-fuer-sql-auf-virtuelle-maschine-pro-instanz": "azure",
  "update-management-fuer-virtuelle-maschinen-pro-instanz": "azure",
  "aoaas-monitoring-fuer-app-services-pro-instanz": "azure",
  "aoaas-monitoring-fuer-datenbanken-pro-instanz": "azure",
  "aoaas-monitoring-fuer-virtuelle-maschinen-pro-instanz": "azure",
  "monitoring-fuer-network-security-groups-pro-tenant": "azure",
  "monitoring-fuer-virtuelle-netzwerke-pro-tenant": "azure",
  "monitoring-hybrid-connectivity-pro-tenant": "azure",
  "monitoring-hybrid-identity-pro-tenant": "azure",
  "monitoring-fuer-sql-managed-instances": "azure",
  "benutzerdefinierte-monitoring-regeln-mit-basispaket-pro-regel":
    "azure",
  "azure-firewall-managed-service": "azure",
  "azure-web-application-firewall": "azure",
  "update-management-fuer-hybrid-identity": "azure",
  "landingzone-pro-tenant": "azure",
  "weitere-workloads-pro-tenant": "azure",
  "virtuellen-server-pro-tenant": "azure",
  "azure-virtual-desktop-for-application-virtualization-bis-99-concurrent-user-pro-single-host":
    "azure",
  "azure-virtual-desktop-for-application-virtualization-bis-149-concurrent-user-pro-single-host":
    "azure",
  "azure-virtual-desktop-for-application-virtualization-150-concurrent-user-single-host-oder-host-pool":
    "azure",
  "desktop-virtualization-windows-365-basis-service": "azure",
  "benutzerdefinierte-monitoring-regeln-ohne-basispaket-pro-regel":
    "azure",

  // Azure Consumption — Beträge CHF/Monat gemäss Sheet
  "azure-landingzone-consumption-costs": "azure",
  "vm-consumption-costs": "azure",
  "workload-consumption-costs": "azure",

  // Cybersecurity — Cyber Defense Services (MA-Staffel)
  "cyber-defense-1-20": "cybersecurity",
  "cyber-defense-21-50": "cybersecurity",
  "cyber-defense-51-99": "cybersecurity",
  "cyber-defense-100-199": "cybersecurity",
  "cyber-defense-200-299": "cybersecurity",
  "cyber-defense-300-399": "cybersecurity",
  "cyber-defense-400-499": "cybersecurity",
  "cyber-defense-500-799": "cybersecurity",
  "cyber-defense-ab-800": "cybersecurity",

  // NCC — Betrieb / Management (Mit/Ohne Incident Management)
  "m365-management": "ncc",
  "endpoint-management": "ncc",
  "telefonie": "ncc",
  "user-help-desk": "ncc",
  "advanced-business-hours": "ncc",
  "fsi-addon-security-level-basic": "ncc",
  "fsi-addon-isae3402": "ncc",
};

export type AnbieterFarben = { border: string; badge: string };

/** Addon-Anbieter für farbliche Unterscheidung. */
export type AddonAnbieter =
  | "ahead"
  | "letsignit"
  | "avepoint"
  | "backup"
  | "seppmail"
  | "scepman"
  | "luware"
  | "asc";

export const ADDON_ANBIETER_LABELS: Record<AddonAnbieter, string> = {
  ahead: "ahead",
  letsignit: "Letsignit",
  avepoint: "AvePoint",
  backup: "Cloud Backup",
  seppmail: "SEPPmail",
  scepman: "SCEPman",
  luware: "Luware",
  asc: "ASC",
};

/** Tailwind-Klassen: linker Rand / Badge pro Anbieter. */
export const ADDON_ANBIETER_COLORS: Record<AddonAnbieter, AnbieterFarben> = {
  ahead: {
    border: "border-l-[3px] border-l-sky-600",
    badge: "bg-sky-100 text-sky-900",
  },
  letsignit: {
    border: "border-l-[3px] border-l-violet-600",
    badge: "bg-violet-100 text-violet-900",
  },
  avepoint: {
    border: "border-l-[3px] border-l-amber-600",
    badge: "bg-amber-100 text-amber-950",
  },
  backup: {
    border: "border-l-[3px] border-l-teal-600",
    badge: "bg-teal-100 text-teal-900",
  },
  seppmail: {
    border: "border-l-[3px] border-l-rose-600",
    badge: "bg-rose-100 text-rose-900",
  },
  scepman: {
    border: "border-l-[3px] border-l-indigo-600",
    badge: "bg-indigo-100 text-indigo-900",
  },
  luware: {
    border: "border-l-[3px] border-l-orange-600",
    badge: "bg-orange-100 text-orange-950",
  },
  asc: {
    border: "border-l-[3px] border-l-emerald-600",
    badge: "bg-emerald-100 text-emerald-900",
  },
};

export function resolveAddonAnbieter(
  productId: string,
  addonArea?: string | null,
): AddonAnbieter | null {
  if (addonArea && addonArea in ADDON_ANBIETER_LABELS) {
    return addonArea as AddonAnbieter;
  }
  if (productId.startsWith("ahead")) return "ahead";
  if (productId.startsWith("letsignit")) return "letsignit";
  if (productId.startsWith("avepoint")) return "avepoint";
  if (productId.startsWith("cloud-backup")) return "backup";
  if (productId.startsWith("seppmail")) return "seppmail";
  if (productId.startsWith("scepman")) return "scepman";
  if (productId.startsWith("luware")) return "luware";
  if (productId.startsWith("asc-")) return "asc";
  return null;
}

/** Service-Anbieter / Gruppen für farbliche Unterscheidung. */
export type ServiceAnbieter =
  | "waas"
  | "backup"
  | "luware"
  | "scepman"
  | "seppmail"
  | "edr"
  | "archivierung"
  | "abh"
  | "itsm";

export const SERVICE_ANBIETER_LABELS: Record<ServiceAnbieter, string> = {
  waas: "Workplace",
  backup: "Cloud Backup",
  luware: "Luware",
  scepman: "SCEPman",
  seppmail: "SEPPmail",
  edr: "EDR / XDR",
  archivierung: "Archivierung",
  abh: "Advanced Business Hours",
  itsm: "ITSM",
};

export const SERVICE_ANBIETER_COLORS: Record<ServiceAnbieter, AnbieterFarben> =
  {
    waas: {
      border: "border-l-[3px] border-l-blue-700",
      badge: "bg-blue-100 text-blue-950",
    },
    backup: ADDON_ANBIETER_COLORS.backup,
    luware: ADDON_ANBIETER_COLORS.luware,
    scepman: ADDON_ANBIETER_COLORS.scepman,
    seppmail: ADDON_ANBIETER_COLORS.seppmail,
    edr: {
      border: "border-l-[3px] border-l-red-700",
      badge: "bg-red-100 text-red-950",
    },
    archivierung: {
      border: "border-l-[3px] border-l-cyan-700",
      badge: "bg-cyan-100 text-cyan-950",
    },
    abh: {
      border: "border-l-[3px] border-l-fuchsia-700",
      badge: "bg-fuchsia-100 text-fuchsia-950",
    },
    itsm: {
      border: "border-l-[3px] border-l-slate-600",
      badge: "bg-slate-200 text-slate-900",
    },
  };

export function resolveServiceAnbieter(
  productId: string,
): ServiceAnbieter | null {
  if (productId.startsWith("workplace-as-a-service")) return "waas";
  if (productId.startsWith("cloud-backup")) return "backup";
  if (productId.startsWith("luware")) return "luware";
  if (productId.startsWith("scepman")) return "scepman";
  if (productId.startsWith("seppmail")) return "seppmail";
  if (productId.startsWith("edr-")) return "edr";
  if (productId.startsWith("archivierung")) return "archivierung";
  if (productId.startsWith("erweiterte-oeffnungszeiten")) return "abh";
  if (productId.startsWith("itsm-")) return "itsm";
  return null;
}

export type ProduktAnbieterStyle = {
  key: string;
  label: string;
  colors: AnbieterFarben;
};

/** Einheitliche Anbieter-Auflösung für Addons und Services. */
export function resolveProduktAnbieter(
  productId: string,
  options?: { kategorie?: ProductKategorie | null; addonArea?: string | null },
): ProduktAnbieterStyle | null {
  const addonKey = resolveAddonAnbieter(productId, options?.addonArea);
  if (addonKey) {
    return {
      key: addonKey,
      label: ADDON_ANBIETER_LABELS[addonKey],
      colors: ADDON_ANBIETER_COLORS[addonKey],
    };
  }

  const serviceKey = resolveServiceAnbieter(productId);
  if (serviceKey) {
    return {
      key: serviceKey,
      label: SERVICE_ANBIETER_LABELS[serviceKey],
      colors: SERVICE_ANBIETER_COLORS[serviceKey],
    };
  }

  return null;
}

export function resolveProductKategorie(
  productId: string,
): ProductKategorie | null {
  return PRODUCT_KATEGORIE_BY_ID[productId] ?? null;
}
