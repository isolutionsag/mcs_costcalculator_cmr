import type { Baustein } from "../data/types";
import { aliasesFor } from "./aliases";
import { agentBausteine, agentBausteinById, followsUserCount } from "./catalog";
import type { AgentProposal } from "./proposal";

const PLACEHOLDER = /^(noch offen|ai-entwurf|ki-entwurf)$/i;

export type QuantityKind = "user" | "flat" | "piece";

export function quantityKind(baustein: Baustein): QuantityKind {
  if (baustein.pricingModel === "pauschal" || /pauschal/i.test(baustein.unitLabel)) {
    return "flat";
  }
  if (followsUserCount(baustein)) return "user";
  return "piece";
}

function cleanName(value: string | null): string | null {
  const trimmed = value?.trim() ?? "";
  if (!trimmed || PLACEHOLDER.test(trimmed)) return null;
  return trimmed;
}

/**
 * Macht aus der Modellantwort eine Kalkulation, die der Katalog hergibt.
 * Unbekannte ids, ungültige Ausprägungen und Mengen an der falschen Einheit fallen weg.
 */
export function sanitizeAgentProposal(proposal: AgentProposal): {
  proposal: AgentProposal;
  droppedIds: string[];
  notes: string[];
} {
  const droppedIds: string[] = [];
  const notes: string[] = [];
  const seen = new Set<string>();
  const userCount =
    proposal.userCount != null &&
    Number.isInteger(proposal.userCount) &&
    proposal.userCount >= 1 &&
    proposal.userCount <= 100_000
      ? proposal.userCount
      : null;
  if (proposal.userCount != null && userCount == null) {
    notes.push("Userzahl verworfen.");
  }

  const changes: AgentProposal["changes"] = [];
  for (const change of proposal.changes) {
    if (seen.has(change.id)) continue;
    seen.add(change.id);
    const baustein = agentBausteinById(change.id);
    if (!baustein) {
      droppedIds.push(change.id);
      continue;
    }
    if (!change.included) {
      changes.push({
        id: change.id,
        included: false,
        quantity: null,
        incidentManagement: null,
        selectedOptionId: null,
      });
      continue;
    }

    const kind = quantityKind(baustein);
    let quantity = change.quantity;
    if (kind === "flat") {
      quantity = 1;
    } else if (kind === "user") {
      if (
        (quantity == null || quantity === 1) &&
        userCount != null &&
        userCount > 1
      ) {
        quantity = userCount;
      } else {
        quantity = quantity ?? userCount;
      }
    } else if (quantity != null && userCount != null && quantity === userCount && userCount > 1) {
      quantity = 1;
      notes.push(`${baustein.name}: Menge auf 1 gesetzt.`);
    } else if (quantity == null) {
      quantity = 1;
    }

    let selectedOptionId = change.selectedOptionId;
    if (selectedOptionId) {
      const known = baustein.auspraegungen?.some(
        (option) => option.id === selectedOptionId,
      );
      if (!known) {
        notes.push(`${baustein.name}: Ausprägung verworfen.`);
        selectedOptionId = null;
      }
    }

    let incidentManagement = change.incidentManagement;
    if (!baustein.incidentSwitch) incidentManagement = null;

    changes.push({
      id: change.id,
      included: true,
      quantity,
      incidentManagement,
      selectedOptionId,
    });
  }

  return {
    proposal: {
      ...proposal,
      customer: cleanName(proposal.customer),
      contactPerson: cleanName(proposal.contactPerson),
      projectName: cleanName(proposal.projectName),
      userCount,
      licenseMode:
        proposal.licenseMode === "npo" || proposal.licenseMode === "profit"
          ? proposal.licenseMode
          : null,
      changes,
      missing: proposal.missing.map((item) => item.trim()).filter(Boolean),
      reply: proposal.reply.trim(),
    },
    droppedIds,
    notes,
  };
}

const GENERIC_TOKEN = new Set([
  "microsoft",
  "service",
  "management",
  "monitoring",
  "hybrid",
  "identity",
  "cloud",
  "betreiben",
  "tenant",
  "basis",
  "ohne",
  "nein",
  "kein",
  "nicht",
  "kunde",
  "kunden",
  "entwickler",
  "aufwand",
  "enterprise",
  "agreement",
]);

function spokenTokens(value: string): string[] {
  return value
    .toLowerCase()
    .replace(/\([^)]*\)/g, " ")
    .split(/[^a-z0-9äöü]+/)
    .filter((word) => word.length >= 4 && !GENERIC_TOKEN.has(word));
}

function mentions(haystack: string, id: string): boolean {
  const baustein = agentBausteinById(id);
  if (!baustein) return false;
  const phrases = [baustein.name, ...aliasesFor(id)].map((item) =>
    item.toLowerCase(),
  );
  if (phrases.some((phrase) => phrase.length >= 4 && haystack.includes(phrase))) {
    return true;
  }
  return phrases
    .flatMap(spokenTokens)
    .some((token) => haystack.includes(token));
}

const OWNERSHIP =
  /selbst|bleibt|beh[aä]lt|nicht bei|nicht von euch|nicht ihr|partner|macht /;
const FEATURE_ASIDE = /st[oö]rung|incident/;

/** «Keine Störung für X» sagt nichts darüber, wer X betreibt. */
export function declinesOwnership(entry: string): boolean {
  const text = entry.toLowerCase();
  if (FEATURE_ASIDE.test(text) && !OWNERSHIP.test(text)) return false;
  return true;
}

/** Nimmt Zeilen weg, deren Leistung sie selbst oder ein Partner behält. */
export function excludeNotFromUs(
  proposal: AgentProposal,
  notFromUs: string[],
): { proposal: AgentProposal; notes: string[] } {
  const blocking = notFromUs.filter(declinesOwnership);
  if (blocking.length === 0) return { proposal, notes: [] };
  const notes: string[] = [];
  const changes = proposal.changes.filter((change) => {
    const baustein = agentBausteinById(change.id);
    if (!baustein || !change.included) return true;
    const hit = blocking.some((entry) => mentions(entry.toLowerCase(), change.id));
    if (!hit) return true;
    notes.push(`${baustein.name} nicht gesetzt, weil es nicht von uns kommen soll.`);
    return false;
  });
  return { proposal: { ...proposal, changes }, notes };
}

function mentionsAnyLine(entries: string[]): boolean {
  const haystack = entries.join("\n").toLowerCase();
  return agentBausteine().some((baustein) => mentions(haystack, baustein.id));
}

function mentionedIn(entries: string[], id: string): boolean {
  return entries.some((entry) => mentions(entry.toLowerCase(), id));
}

/**
 * Incident nur, wenn es gesagt wurde.
 * Eine allgemeine Absage gilt für alle Zeilen, eine allgemeine Zusage auch,
 * ausser eine Zeile ist einzeln ausgenommen.
 */
export function applyIncidentFacts(
  proposal: AgentProposal,
  incidentWants: string[],
  incidentDeclined: string[],
): AgentProposal {
  const globalWant = incidentWants.length > 0 && !mentionsAnyLine(incidentWants);
  const globalDecline =
    incidentDeclined.length > 0 && !mentionsAnyLine(incidentDeclined);
  const changes = proposal.changes.map((change) => {
    const baustein = agentBausteinById(change.id);
    if (!baustein?.incidentSwitch || !change.included) {
      return { ...change, incidentManagement: null };
    }
    const wanted = mentionedIn(incidentWants, change.id);
    const declined = mentionedIn(incidentDeclined, change.id);
    let incidentManagement: boolean | null = null;
    if (declined || (globalDecline && !wanted)) incidentManagement = false;
    else if (wanted || globalWant) incidentManagement = true;
    return { ...change, incidentManagement };
  });
  return { ...proposal, changes };
}

/** Stör-Sätze und Wünsche, die schon eine gesetzte Zeile nennen, sind nicht offen. */
export function openTopics(
  items: string[],
  changes: AgentProposal["changes"],
): string[] {
  return items.filter((item) => {
    const text = item.toLowerCase();
    if (FEATURE_ASIDE.test(text) && !agentBausteine().some((baustein) => mentions(text, baustein.id))) {
      return false;
    }
    return !changes.some(
      (change) => change.included && mentions(text, change.id),
    );
  });
}

function negatesProduct(want: string): boolean {
  const text = want.toLowerCase().replace(/ohne st[oö]rung\w*/g, " ");
  return /\bnein\b|nicht |kein /.test(text);
}

function runsItThemselves(want: string, id: string): boolean {
  const text = want.toLowerCase();
  return /selber|selbst/.test(text) && mentions(text, id);
}

/**
 * Steht ein Wunsch eindeutig auf einer Katalogzeile und sie betreiben sie nicht selbst,
 * bleibt die Zeile gesetzt. Eine Absage von Incident ist keine Absage der Zeile.
 */
export function ensureWanted(
  proposal: AgentProposal,
  wants: string[],
  notFromUs: string[],
): AgentProposal {
  const blocking = notFromUs.filter(declinesOwnership);
  const have = new Set(
    proposal.changes.filter((change) => change.included).map((change) => change.id),
  );
  const extra: AgentProposal["changes"] = [];
  for (const want of wants) {
    if (negatesProduct(want)) continue;
    const hits = agentBausteine().filter(
      (baustein) =>
        mentions(want.toLowerCase(), baustein.id) && !runsItThemselves(want, baustein.id),
    );
    if (hits.length !== 1) continue;
    const id = hits[0].id;
    if (have.has(id)) continue;
    if (blocking.some((entry) => mentions(entry.toLowerCase(), id))) continue;
    have.add(id);
    extra.push({
      id,
      included: true,
      quantity: null,
      incidentManagement: null,
      selectedOptionId: null,
    });
  }
  return { ...proposal, changes: [...proposal.changes, ...extra] };
}

/**
 * Mehrdeutige Wünsche werden nicht in die Kalkulation geschrieben.
 * Die Auswahl bleibt eine Frage an den Kunden.
 */
export function holdAmbiguous(
  proposal: AgentProposal,
  wants: string[],
): { proposal: AgentProposal; questions: string[]; wants: string[] } {
  const hitsOf = (want: string) => {
    if (negatesProduct(want)) return [];
    return agentBausteine().filter(
      (baustein) =>
        mentions(want.toLowerCase(), baustein.id) &&
        !runsItThemselves(want, baustein.id),
    );
  };

  const uniqueIds = new Set<string>();
  const ambiguous: { want: string; ids: string[] }[] = [];
  for (const want of wants) {
    const hits = hitsOf(want);
    if (hits.length === 0) continue;
    if (hits.length === 1) {
      uniqueIds.add(hits[0].id);
      continue;
    }
    const text = want.toLowerCase();
    const named = hits.filter((baustein) => {
      if (text.includes(baustein.name.toLowerCase())) return true;
      return aliasesFor(baustein.id).some(
        (alias) => alias.length >= 4 && text.includes(alias.toLowerCase()),
      );
    });
    if (named.length === 1) {
      uniqueIds.add(named[0].id);
      continue;
    }
    ambiguous.push({ want, ids: hits.map((item) => item.id) });
  }

  const drop = new Set<string>();
  const questions: string[] = [];
  const questioned: string[] = [];
  for (const item of ambiguous) {
    const removable = item.ids.filter((id) => !uniqueIds.has(id));
    if (removable.length === 0 || questioned.includes(item.want)) continue;
    questioned.push(item.want);
    for (const change of proposal.changes) {
      if (change.included && removable.includes(change.id)) drop.add(change.id);
    }
    questions.push(`Welche Variante ist gemeint: ${item.want}?`);
  }

  if (drop.size === 0 && questions.length === 0) {
    return { proposal, questions: [], wants: [] };
  }

  return {
    proposal: {
      ...proposal,
      changes: proposal.changes.filter(
        (change) => !change.included || !drop.has(change.id),
      ),
    },
    questions,
    wants: questioned,
  };
}

/** Behält nur Zeilen, deren Name oder Alias in den Wünschen vorkommt. */
export function keepMentioned(
  proposal: AgentProposal,
  wants: string[],
): AgentProposal {
  const haystack = wants.join(" \n ").toLowerCase();
  const changes = proposal.changes.filter((change) => {
    if (!change.included) return false;
    const baustein = agentBausteinById(change.id);
    if (!baustein) return false;
    if (wants.some((want) => runsItThemselves(want, change.id))) return false;
    const tokens = [baustein.name, ...aliasesFor(change.id)].flatMap(spokenTokens);
    return mentions(haystack, change.id) || tokens.some((token) => haystack.includes(token));
  });
  return { ...proposal, changes };
}

export function unmatchedWants(
  wants: string[],
  changes: AgentProposal["changes"],
): string[] {
  return wants.filter((want) => {
    const haystack = want.toLowerCase();
    return !changes.some((change) => {
      const baustein = agentBausteinById(change.id);
      if (!baustein || !change.included) return false;
      return [baustein.name, ...aliasesFor(change.id)]
        .flatMap(spokenTokens)
        .some((token) => haystack.includes(token)) || mentions(haystack, change.id);
    });
  });
}

export function describeResult(proposal: AgentProposal, notes: string[]): string {
  const set = proposal.changes
    .filter((change) => change.included)
    .map((change) => {
      const name = agentBausteinById(change.id)?.name ?? change.id;
      const amount = change.quantity != null ? `, ${change.quantity}` : "";
      const incident =
        change.incidentManagement === true
          ? ", mit Incident"
          : change.incidentManagement === false
            ? ", ohne Incident"
            : "";
      return `${name}${amount}${incident}`;
    });
  const head = [
    proposal.customer ? `Kunde ${proposal.customer}` : null,
    proposal.contactPerson ? `Kontakt ${proposal.contactPerson}` : null,
    proposal.userCount != null ? `${proposal.userCount} User` : null,
    proposal.licenseMode === "npo" ? "Nonprofit" : null,
  ].filter((part): part is string => Boolean(part));
  const parts = [
    head.length > 0 ? `${head.join(", ")}.` : null,
    set.length > 0 ? `Gesetzt: ${set.join(". ")}.` : "Keine Katalogzeile gesetzt.",
    notes.length > 0 ? notes.join(" ") : null,
    proposal.missing.length > 0 ? `Offen: ${proposal.missing.join("; ")}.` : null,
  ];
  return parts.filter(Boolean).join(" ");
}
