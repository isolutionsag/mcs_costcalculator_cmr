import { createDefaultLines, ensureLine } from "@/lib/defaults";
import type { Calculation, LineState } from "@/lib/data/types";

export interface AssistantResult {
  calculation: Calculation;
  reply: string;
  changedBausteinIds: string[];
  recognized: boolean;
}

const BETRIEB_USER_IDS = [
  "m365-management",
  "intune-management",
  "endpoint-management",
  "telefonie",
  "user-help-desk",
  "advanced-business-hours",
  "security-level",
  "isae3402",
] as const;

const BETRIEB_DEFAULT_ON = new Set([
  "m365-management",
  "intune-management",
  "endpoint-management",
  "telefonie",
  "user-help-desk",
]);

const LICENSE_IDS = [
  "microsoft-365-e3-mit-teams",
  "microsoft-365-e5-mit-teams",
  "exchange-online-plan-2",
  "microsoft-defender-for-endpoint-p2",
] as const;

function cloneCalculation(calculation: Calculation): Calculation {
  return {
    ...calculation,
    lines: structuredClone(calculation.lines),
  };
}

function setLine(
  calculation: Calculation,
  bausteinId: string,
  patch: Partial<LineState>,
  changed: Set<string>,
) {
  const existing = ensureLine(calculation.lines, bausteinId, {
    included: false,
    quantity: 1,
  });
  calculation.lines[bausteinId] = { ...existing, ...patch };
  changed.add(bausteinId);
}

function extractUserCount(message: string): number | null {
  const match =
    message.match(/(\d+)\s*user/i) ??
    message.match(/(\d+)\s*benutzer/i) ??
    message.match(/(\d+)\s*nutzende/i);
  if (!match) return null;
  return Number(match[1]);
}

function wantsMoreUsers(message: string): boolean {
  return /mehr\s+user|mehr\s+benutzer|erhöhe.*user|mehr\s+nutzende/i.test(
    message,
  );
}

function wantsWithoutEndpoint(message: string): boolean {
  return /ohne\s+endpoint|kein\s+endpoint|endpoint\s+weg|ohne\s+endpoint\s+management/i.test(
    message,
  );
}

function wantsDefender(message: string): boolean {
  return /defender\s+dazu|mit\s+defender|defender\s+hinzu|defender\s+ergänzen/i.test(
    message,
  );
}

function extractLicenseDiscount(message: string): number | null {
  const match =
    message.match(/(\d+(?:[.,]\d+)?)\s*(?:%|prozent)\s*(?:rabatt\s*)?(?:auf\s+)?lizenzen/i) ??
    message.match(/rabatt\s*(?:von\s*)?(\d+(?:[.,]\d+)?)\s*(?:%|prozent)\s*(?:auf\s+)?lizenzen/i) ??
    message.match(/lizenzen[^\d]*(\d+(?:[.,]\d+)?)\s*(?:%|prozent)/i);
  if (!match) return null;
  return Number(match[1].replace(",", "."));
}

/**
 * Simulierter Assistent — einzige Stelle für späteren echten KI-Aufruf.
 * Erkennt einfache Schlüsselwörter und mutiert den Entwurf.
 */
export function applyAssistantMessage(
  calculation: Calculation,
  message: string,
): AssistantResult {
  const next = cloneCalculation(calculation);
  const changed = new Set<string>();
  const notes: string[] = [];
  const text = message.trim();

  if (!text) {
    return {
      calculation: next,
      reply: "Was soll ich an der Kalkulation ändern?",
      changedBausteinIds: [],
      recognized: false,
    };
  }

  const userCount = extractUserCount(text);
  if (userCount != null) {
    for (const id of BETRIEB_USER_IDS) {
      const current = ensureLine(next.lines, id, {
        included: BETRIEB_DEFAULT_ON.has(id),
        quantity: userCount,
      });
      setLine(
        next,
        id,
        {
          included: current.included || BETRIEB_DEFAULT_ON.has(id),
          quantity: userCount,
        },
        changed,
      );
    }
    for (const id of LICENSE_IDS) {
      const current = ensureLine(next.lines, id);
      if (current.included) {
        setLine(next, id, { quantity: userCount }, changed);
      }
    }
    notes.push(`Anzahl auf ${userCount} User gesetzt`);
  } else if (wantsMoreUsers(text)) {
    for (const id of BETRIEB_USER_IDS) {
      const current = ensureLine(next.lines, id, {
        included: false,
        quantity: 120,
      });
      if (current.included) {
        setLine(next, id, { quantity: current.quantity + 20 }, changed);
      }
    }
    notes.push("User-Anzahl um 20 erhöht");
  }

  if (wantsWithoutEndpoint(text)) {
    setLine(next, "endpoint-management", { included: false }, changed);
    notes.push("Endpoint Management abgewählt");
  }

  if (wantsDefender(text)) {
    const qty =
      ensureLine(next.lines, "m365-management", { quantity: 120 }).quantity ||
      120;
    setLine(
      next,
      "microsoft-defender-for-endpoint-p2",
      {
        included: true,
        quantity: qty,
        bookingType: "jaehrlichVorauszahlung",
      },
      changed,
    );
    setLine(
      next,
      "microsoft-defender-for-office-365-plan-2",
      {
        included: true,
        quantity: qty,
        bookingType: "jaehrlichVorauszahlung",
      },
      changed,
    );
    notes.push("Defender hinzugefügt");
  }

  const licenseDiscount = extractLicenseDiscount(text);
  if (licenseDiscount != null) {
    for (const id of LICENSE_IDS) {
      setLine(
        next,
        id,
        {
          included: true,
          quantity:
            ensureLine(next.lines, id, { quantity: 120 }).quantity || 120,
          discountPercent: licenseDiscount,
        },
        changed,
      );
    }
    notes.push(`${licenseDiscount} % Rabatt auf Lizenzen`);
  }

  if (notes.length === 0) {
    return {
      calculation: next,
      reply:
        "Das habe ich nicht erkannt. Versuche z. B. «120 User», «ohne Endpoint», «Defender dazu» oder «10 Prozent Rabatt auf Lizenzen».",
      changedBausteinIds: [],
      recognized: false,
    };
  }

  return {
    calculation: next,
    reply: notes.join("; ") + ".",
    changedBausteinIds: [...changed],
    recognized: true,
  };
}

/** Neuer Chat-Entwurf mit Standard-Bausteinen. */
export function createAssistantDraft(): Calculation {
  return {
    id: "assistant-draft",
    name: "KI-Entwurf",
    customer: "",
    contactPerson: "",
    type: "Managed Services",
    status: "entwurf",
    createdBy: "Assistent",
    createdAt: new Date().toISOString(),
    licenseMode: "profit",
    lines: createDefaultLines(),
  };
}
