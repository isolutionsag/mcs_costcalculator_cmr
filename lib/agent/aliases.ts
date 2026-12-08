/**
 * Gesprochene Formen, die im Produktnamen nicht vorkommen.
 * Gilt für jedes Gespräch, nicht für einen einzelnen Kunden.
 */
export const AGENT_ALIASES: Record<string, readonly string[]> = {
  "m365-management": ["M365 betreiben", "Microsoft 365 betreiben"],
  "intune-management": ["Intune"],
  "endpoint-management": ["Endpoint", "Geräteverwaltung"],
  "telefonie": ["Telefonie", "Teams Telefonie"],
  "user-help-desk": ["Help Desk", "Service Desk"],
  "advanced-business-hours": ["erweiterte Öffnungszeiten"],
  isae3402: ["ISAE", "ISAE 3402"],
  "security-level": ["Security Level"],
  "workplace-as-a-service": ["Workplace as a Service", "WaaS"],
  "monitoring-hybrid-identity-pro-tenant": [
    "AD Sync",
    "ADSync",
    "AD-Sync",
    "Entra Connect",
    "Hybrid Identity",
  ],
  "cloud-backup-fuer-microsoft-365-unlimitierte-aufbewahrungszeit": [
    "Backup Microsoft 365",
    "M365 Backup",
  ],
  "cloud-backup-light-fuer-microsoft-365-3-jahre-aufbewahrungszeit": [
    "Backup Light",
  ],
};

export function aliasesFor(id: string): readonly string[] {
  return AGENT_ALIASES[id] ?? [];
}
