import { useCallback, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { LiveGespraech } from "@/components/ai/live-gespraech";
import { applyAgentProposal } from "@/lib/agent/apply";
import {
  agentProposalSchema,
  mapAgentError,
} from "@/lib/agent/proposal";
import { agentStateFromCalculation } from "@/lib/agent/state";
import { getApi } from "@/lib/api";
import type { Calculation } from "@/lib/data/types";
import { buildTranscriptRequest } from "@/lib/live/pipeline";
import { useCalculationStore } from "@/lib/store/calculation-store";
import { useStoreHydration } from "@/lib/store/use-hydration";

function localDev(): boolean {
  const host = window.location.hostname;
  return host === "localhost" || host === "127.0.0.1";
}

async function proposeTranscript(
  calculation: Calculation,
  transcript: string,
) {
  const response = await fetch("/api/agent", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(
      buildTranscriptRequest(transcript, agentStateFromCalculation(calculation)),
    ),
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

export function LiveGespraechPage({ className }: { className?: string } = {}) {
  const hydrated = useStoreHydration();
  const navigate = useNavigate();
  const ai = useCalculationStore((state) => state.ai);
  const draft = useCalculationStore((state) =>
    state.ai?.draftCalculationId
      ? state.getById(state.ai.draftCalculationId)
      : undefined,
  );
  const upsert = useCalculationStore((state) => state.upsert);
  const setHighlights = useCalculationStore((state) => state.setHighlights);
  const clearHighlights = useCalculationStore((state) => state.clearHighlights);
  const highlights = ai.highlightedBausteinIds;

  useEffect(() => {
    if (highlights.length === 0) return;
    const timer = window.setTimeout(() => clearHighlights(), 2000);
    return () => window.clearTimeout(timer);
  }, [highlights, clearHighlights]);

  const ensureDraft = useCallback(async (): Promise<Calculation> => {
    const state = useCalculationStore.getState();
    const draftId = state.ai.draftCalculationId;
    if (draftId) {
      const local = state.getById(draftId);
      if (local) return local;
      const remote = await getApi().getCalculation(draftId);
      if (remote) {
        state.upsert(remote);
        return remote;
      }
    }
    const created = await getApi().createCalculation({
      name: "AI-Entwurf",
      customer: "Noch offen",
      contactPerson: "",
    });
    state.upsert(created);
    useCalculationStore.setState((prev) => ({
      ai: { ...prev.ai, draftCalculationId: created.id },
    }));
    return created;
  }, []);

  const onTranscript = useCallback(
    async (text: string) => {
      const current = await ensureDraft();
      const proposal = await proposeTranscript(current, text);
      const result = applyAgentProposal(current, proposal);
      upsert(result.calculation);
      setHighlights(result.changedBausteinIds);
      await getApi().updateCalculation(result.calculation.id, {
        name: result.calculation.name,
        customer: result.calculation.customer,
        contactPerson: result.calculation.contactPerson,
        ...(result.calculation.userCount != null
          ? { userCount: result.calculation.userCount }
          : {}),
        licenseMode: result.calculation.licenseMode,
      });
      if (result.changedBausteinIds.length > 0) {
        await getApi().upsertCalculationLines(
          result.calculation.id,
          result.changedBausteinIds.map((bausteinId) => ({
            bausteinId,
            line: result.calculation.lines[bausteinId],
          })),
        );
      }
      return proposal;
    },
    [ensureDraft, setHighlights, upsert],
  );

  const onSave = useCallback(async () => {
    const state = useCalculationStore.getState();
    const id = state.ai.draftCalculationId;
    const calculation = id ? state.getById(id) : undefined;
    if (!calculation) throw new Error("Noch kein Entwurf.");
    const api = getApi();
    await api.updateCalculation(calculation.id, {
      name: calculation.name,
      customer: calculation.customer,
      contactPerson: calculation.contactPerson,
      ...(calculation.userCount != null
        ? { userCount: calculation.userCount }
        : {}),
      licenseMode: calculation.licenseMode,
      status: "entwurf",
    });
    const lines = Object.entries(calculation.lines).map(([bausteinId, line]) => ({
      bausteinId,
      line,
    }));
    if (lines.length > 0) {
      await api.upsertCalculationLines(calculation.id, lines);
    }
    state.saveDraft(calculation.id);
  }, []);

  if (!hydrated) {
    return (
      <div className="px-8 py-8">
        <p className="text-body text-ink-muted">Laden…</p>
      </div>
    );
  }

  return (
    <LiveGespraech
      className={className}
      calculation={draft}
      localDev={localDev()}
      onBegin={async () => {
        await ensureDraft();
      }}
      onTranscript={onTranscript}
      onSave={onSave}
      onOpen={
        draft
          ? () => {
              navigate(`/kalkulation/${draft.id}`);
            }
          : undefined
      }
    />
  );
}
