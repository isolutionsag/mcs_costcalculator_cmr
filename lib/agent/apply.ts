import { ensureLine } from "../defaults";
import type { Calculation } from "../data/types";
import { sanitizeAgentProposal } from "./validate";
import type { AgentProposal } from "./proposal";

export interface ApplyAgentResult {
  calculation: Calculation;
  changedBausteinIds: string[];
  reply: string;
}

function cloneCalculation(calculation: Calculation): Calculation {
  return {
    ...calculation,
    lines: structuredClone(calculation.lines),
  };
}

/**
 * Schreibt nur bekannte Katalog-IDs in die Kalkulation.
 * Preise und Rabatt bleiben unberührt.
 */
export function applyAgentProposal(
  calculation: Calculation,
  proposal: AgentProposal,
): ApplyAgentResult {
  const clean = sanitizeAgentProposal(proposal);
  const next = cloneCalculation(calculation);
  const changed = new Set<string>();

  if (clean.proposal.customer) next.customer = clean.proposal.customer;
  if (clean.proposal.contactPerson) next.contactPerson = clean.proposal.contactPerson;
  if (clean.proposal.projectName) next.name = clean.proposal.projectName;
  if (clean.proposal.userCount != null) next.userCount = clean.proposal.userCount;
  if (clean.proposal.licenseMode) next.licenseMode = clean.proposal.licenseMode;

  for (const change of clean.proposal.changes) {
    const existing = ensureLine(next.lines, change.id, {
      included: false,
      quantity: change.quantity ?? clean.proposal.userCount ?? next.userCount ?? 1,
    });
    if (!change.included) {
      if (next.lines[change.id]?.included) {
        next.lines[change.id] = { ...existing, included: false };
        changed.add(change.id);
      }
      continue;
    }
    next.lines[change.id] = {
      ...existing,
      included: true,
      quantity: change.quantity ?? existing.quantity,
      selectedOptionId: change.selectedOptionId ?? existing.selectedOptionId,
      incidentManagement:
        change.incidentManagement ?? existing.incidentManagement,
    };
    changed.add(change.id);
  }

  const notes = [clean.proposal.reply].filter(Boolean);
  if (clean.proposal.missing.length > 0 && !clean.proposal.reply.includes("Offen:")) {
    notes.push(`Offen: ${clean.proposal.missing.join("; ")}.`);
  }
  if (clean.droppedIds.length > 0) {
    notes.push(
      `Nicht im Katalog und deshalb nicht gesetzt: ${clean.droppedIds.join(", ")}.`,
    );
  }
  if (clean.notes.length > 0) notes.push(clean.notes.join(" "));
  if (notes.length === 0) notes.push("Ich habe im Text keine Zeile erkannt.");

  return {
    calculation: next,
    changedBausteinIds: [...changed],
    reply: notes.join(" "),
  };
}
