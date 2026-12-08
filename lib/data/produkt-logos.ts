import ahead from "@/assets/logos/ahead.png";
import avepoint from "@/assets/logos/avepoint.svg";
import azureBackup from "@/assets/logos/azure-backup.png";
import azureDesktop from "@/assets/logos/azure-desktop.png";
import azureMonitor from "@/assets/logos/azure-monitor.png";
import azureNetwork from "@/assets/logos/azure-network.png";
import azureUpdate from "@/assets/logos/azure-update.jpg";
import azure from "@/assets/logos/azure.webp";
import copilot from "@/assets/logos/copilot.webp";
import defender from "@/assets/logos/defender.webp";
import exchange from "@/assets/logos/exchange.png";
import letsignit from "@/assets/logos/letsignit.png";
import luware from "@/assets/logos/luware.png";
import m365 from "@/assets/logos/m365.webp";
import scepman from "@/assets/logos/scepman.png";
import seppmail from "@/assets/logos/seppmail.png";
import teams from "@/assets/logos/teams.webp";
import { PRODUCT_KATEGORIE_BY_ID } from "@/lib/data/produkt-kategorien";

/** Logo zur Produktmarke. null = kein geliefertes Logo. */
export function resolveProductLogo(productId: string): string | null {
  if (productId.startsWith("ahead")) return ahead;
  if (productId.startsWith("seppmail")) return seppmail;
  if (productId.startsWith("luware")) return luware;
  if (productId.startsWith("avepoint")) return avepoint;
  if (productId.startsWith("scepman")) return scepman;
  if (productId.startsWith("letsignit")) return letsignit;
  if (productId.includes("defender")) return defender;
  if (productId.includes("copilot")) return copilot;
  if (productId.startsWith("exchange-")) return exchange;
  if (
    productId.startsWith("teams-") ||
    productId.includes("audio-conferencing")
  ) {
    return teams;
  }
  if (
    productId.startsWith("microsoft-365") ||
    productId.startsWith("additional-sharepoint")
  ) {
    return m365;
  }
  if (productId.startsWith("backup-")) return azureBackup;
  if (productId.startsWith("update-management")) return azureUpdate;
  if (productId.includes("monitoring")) return azureMonitor;
  if (
    productId.startsWith("azure-firewall") ||
    productId.startsWith("azure-web-application-firewall")
  ) {
    return azureNetwork;
  }
  if (
    productId.startsWith("azure-virtual-desktop") ||
    productId.startsWith("desktop-virtualization") ||
    productId.startsWith("virtuellen-server")
  ) {
    return azureDesktop;
  }
  if (PRODUCT_KATEGORIE_BY_ID[productId] === "azure") return azure;
  return null;
}
