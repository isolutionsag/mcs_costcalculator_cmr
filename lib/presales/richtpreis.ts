import { applyAgentProposal } from "@/lib/agent/apply";
import { proposeWithFoundry } from "@/lib/agent/foundry";
import { agentProposalSchema, mapAgentError } from "@/lib/agent/proposal";
import { getApi } from "@/lib/api";
import type { PresalesFall } from "./fall";
import { faktenAusAntworten } from "./fakten";

function agentLokal(): boolean {
  return (
    typeof window !== "undefined" &&
    window.parent === window &&
    window.location.hostname === "localhost"
  );
}

async function vorschlagFuerKalkulation(transcript: string) {
  if (!agentLokal()) {
    return proposeWithFoundry({
      transcript,
      instruction:
        "Wähle nur Produkte und Mengen, die im Transkript stehen. Erfinde keine Preise.",
      current: { lines: [] },
    });
  }
  const response = await fetch("/api/agent", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({
      transcript,
      instruction:
        "Wähle nur Produkte und Mengen, die im Transkript stehen. Erfinde keine Preise.",
    }),
  });
  let payload: unknown;
  try {
    payload = await response.json();
  } catch {
    throw new Error("Agent-Aufruf fehlgeschlagen.");
  }
  if (!response.ok) {
    const message =
      payload &&
      typeof payload === "object" &&
      "message" in payload &&
      typeof payload.message === "string"
        ? payload.message
        : mapAgentError(new Error("agent_failed")).message;
    throw new Error(message);
  }
  return agentProposalSchema.parse(
    payload && typeof payload === "object" && "proposal" in payload
      ? payload.proposal
      : null,
  );
}

/**
 * Legt eine Kalkulation aus belegten Antworten an und lässt den bestehenden
 * Agenten nur Katalogpositionen setzen. Preise rechnet die Kalkulation.
 */
export async function erstelleRichtpreis(
  fall: PresalesFall,
): Promise<{ calculationId: string; reply: string }> {
  const fakten = faktenAusAntworten(fall.antworten);
  const api = getApi();
  const created = await api.createCalculation({
    name: `${fall.opportunityName} Richtpreis`,
    customer: fakten.customer || fall.customer,
    crmId: fall.accountId ?? undefined,
    contactPerson: fakten.contactPerson ?? "",
    userCount: fakten.userCount ?? undefined,
    licenseMode: fakten.licenseMode ?? undefined,
  });
  let reply = "Entwurf ohne Produktvorschlag. Im Transkript steht noch zu wenig.";
  if (fall.transcript.trim()) {
    try {
      const proposal = await vorschlagFuerKalkulation(fall.transcript);
      const applied = applyAgentProposal(created, proposal);
      if (fakten.customer) applied.calculation.customer = fakten.customer;
      if (fakten.contactPerson) {
        applied.calculation.contactPerson = fakten.contactPerson;
      }
      if (fakten.userCount != null) applied.calculation.userCount = fakten.userCount;
      if (fakten.licenseMode) applied.calculation.licenseMode = fakten.licenseMode;
      await api.updateCalculation(created.id, {
        name: applied.calculation.name,
        customer: applied.calculation.customer,
        contactPerson: applied.calculation.contactPerson,
        ...(applied.calculation.userCount != null
          ? { userCount: applied.calculation.userCount }
          : {}),
        licenseMode: applied.calculation.licenseMode,
      });
      if (applied.changedBausteinIds.length > 0) {
        await api.upsertCalculationLines(
          created.id,
          applied.changedBausteinIds.map((bausteinId) => ({
            bausteinId,
            line: applied.calculation.lines[bausteinId],
          })),
        );
      }
      reply = applied.reply;
    } catch (error) {
      reply =
        error instanceof Error
          ? error.message
          : "Produktvorschlag fehlgeschlagen. Der Entwurf ist leer.";
    }
  }
  return { calculationId: created.id, reply };
}
