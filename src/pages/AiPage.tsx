import { useCallback, useEffect, useRef, useState } from "react";
import { ChatThread } from "@/components/ai/chat-thread";
import { LiveCallBar, useLiveCall } from "@/components/ai/live-call";
import { SummaryPreview } from "@/components/kalkulation/summary-preview";
import { BrandMark, Button, Composer } from "@/components/ui";
import { applyAgentProposal } from "@/lib/agent/apply";
import { proposeWithFoundry } from "@/lib/agent/foundry";
import {
  agentProposalSchema,
  mapAgentError,
  type AgentProposal,
} from "@/lib/agent/proposal";
import { agentStateFromCalculation } from "@/lib/agent/state";
import { readTranscriptFile } from "@/lib/agent/transcript";
import { ApiError, getApi } from "@/lib/api";
import type { Calculation } from "@/lib/data/types";
import { useCalculationStore } from "@/lib/store/calculation-store";
import { useStoreHydration } from "@/lib/store/use-hydration";

function assistantMessage(err: unknown): string {
  const raw = err instanceof Error ? err.message : "";
  if (/could not be found|requested app file/i.test(raw)) {
    return "Der Assistent ist gerade nicht erreichbar.";
  }
  const mapped = mapAgentError(err);
  if (mapped.message !== "Agent-Aufruf fehlgeschlagen.") return mapped.message;
  if (raw && raw.length < 180 && !/key|token|secret|authorization/i.test(raw)) {
    return raw;
  }
  return mapped.message;
}

function teamsLokal(): boolean {
  return window.location.hostname === "localhost";
}

async function askLocalAgent(request: {
  instruction: string;
  transcript?: string;
  current: ReturnType<typeof agentStateFromCalculation>;
}): Promise<AgentProposal> {
  const response = await fetch("/api/agent", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(request),
  });
  let payload: unknown = null;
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
        : "Agent-Aufruf fehlgeschlagen.";
    throw new Error(message);
  }
  return agentProposalSchema.parse(
    payload && typeof payload === "object" && "proposal" in payload
      ? payload.proposal
      : null,
  );
}

const SUGGESTIONS = [
  "Betrieb kalkulieren",
  "Projektkosten schätzen",
  "Eine Zahl erklären",
] as const;

export function AiPage() {
  const hydrated = useStoreHydration();
  const ai = useCalculationStore((s) => s.ai);
  const draft = useCalculationStore((s) =>
    s.ai?.draftCalculationId
      ? s.getById(s.ai.draftCalculationId)
      : undefined,
  );
  const upsert = useCalculationStore((s) => s.upsert);
  const setAiMode = useCalculationStore((s) => s.setAiMode);
  const resetAiChat = useCalculationStore((s) => s.resetAiChat);
  const addChatMessage = useCalculationStore((s) => s.addChatMessage);
  const setTranscriptName = useCalculationStore((s) => s.setTranscriptName);
  const setHighlights = useCalculationStore((s) => s.setHighlights);
  const clearHighlights = useCalculationStore((s) => s.clearHighlights);

  const [input, setInput] = useState("");
  const [isTyping, setIsTyping] = useState(false);
  const [bootError, setBootError] = useState<string | null>(null);
  const transcriptRef = useRef("");

  const highlights = ai?.highlightedBausteinIds ?? [];
  const messages = ai?.messages ?? [];

  useEffect(() => {
    if (highlights.length === 0) return;
    const timer = window.setTimeout(() => clearHighlights(), 2000);
    return () => window.clearTimeout(timer);
  }, [highlights, clearHighlights]);

  const ensureAiDraft = useCallback(async (): Promise<Calculation> => {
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

  const commitProposal = useCallback(
    async (proposal: AgentProposal) => {
      const current = await ensureAiDraft();
      const result = applyAgentProposal(current, proposal);
      upsert(result.calculation);
      setHighlights(result.changedBausteinIds);
      setAiMode("chat");
      await getApi().updateCalculation(result.calculation.id, {
        name: result.calculation.name,
        customer: result.calculation.customer,
        contactPerson: result.calculation.contactPerson,
        userCount: result.calculation.userCount,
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
    },
    [ensureAiDraft, setAiMode, setHighlights, upsert],
  );

  const live = useLiveCall(
    commitProposal,
    draft?.customer != null && draft.lines
      ? agentStateFromCalculation(draft)
      : null,
  );

  const runAssistant = useCallback(
    async (text: string) => {
      const trimmed = text.trim();
      if ((!trimmed && !transcriptRef.current) || isTyping) return;

      setBootError(null);
      setAiMode("chat");
      addChatMessage({
        role: "user",
        content: trimmed || "Transkript",
      });
      setInput("");
      setIsTyping(true);

      try {
        const current = await ensureAiDraft();
        const instruction =
          trimmed || "Erstelle die Kalkulation aus dem Transkript.";
        const request = {
          instruction,
          transcript: transcriptRef.current || undefined,
          current: agentStateFromCalculation(current),
        };
        const proposal =
          window.location.hostname === "localhost"
            ? await askLocalAgent(request)
            : await proposeWithFoundry(request);
        await commitProposal(proposal);
        addChatMessage({ role: "assistant", content: proposal.reply });
      } catch (err) {
        console.error(err);
        const message =
          err instanceof ApiError ? err.message : assistantMessage(err);
        setBootError(message);
        addChatMessage({ role: "assistant", content: message });
      } finally {
        setIsTyping(false);
      }
    },
    [
      addChatMessage,
      commitProposal,
      isTyping,
    ],
  );

  if (!hydrated) {
    return (
      <div className="px-8 py-8">
        <p className="text-body text-ink-muted">Laden…</p>
      </div>
    );
  }

  if ((ai?.mode ?? "start") === "start") {
    return (
      <div className="bg-aurora flex min-h-screen flex-col items-center justify-center px-6 py-12">
        <div className="flex w-full max-w-[720px] flex-col items-center text-center">
          <BrandMark size="lg" />
          <h1 className="mt-6 text-display text-ink">
            Was möchtest du erstellen?
          </h1>
          <p className="mt-3 max-w-xl text-body text-ink-muted">
            Beschreibe die Kalkulation oder lade ein Kundengespräch hoch. Du
            kannst sie danach von Hand anpassen.
          </p>

          <div className="mt-8 w-full text-left">
            <Composer
              value={input}
              onChange={setInput}
              rows={3}
              submitLabel="Erstellen"
              placeholder="Beschreibe die Kalkulation…"
              attachedFileName={ai?.transcriptName}
              onAttachTranscript={(file) => {
                void readTranscriptFile(file)
                  .then((text) => {
                    transcriptRef.current = text;
                    setTranscriptName(file.name);
                    setBootError(null);
                  })
                  .catch((err: unknown) => {
                    transcriptRef.current = "";
                    setTranscriptName(null);
                    setBootError(
                      err instanceof Error
                        ? err.message
                        : "Transkript konnte nicht gelesen werden.",
                    );
                  });
              }}
              onRemoveAttachment={() => {
                transcriptRef.current = "";
                setTranscriptName(null);
              }}
              onSubmit={(value) => void runAssistant(value)}
              disabled={isTyping}
            />
          </div>

          {bootError ? (
            <p className="mt-4 text-body-sm text-status-danger">{bootError}</p>
          ) : null}

          {teamsLokal() ? (
            <LiveCallBar
              className="mt-6"
              view={live.view}
              loaded={live.loaded}
              loginError={live.loginError}
              onStart={() => void live.start()}
              onStop={() => void live.stop()}
            />
          ) : null}

          <div className="mt-6 flex flex-wrap justify-center gap-3">
            {SUGGESTIONS.map((suggestion) => (
              <Button
                key={suggestion}
                type="button"
                variant="secondary"
                onClick={() => void runAssistant(suggestion)}
              >
                {suggestion}
              </Button>
            ))}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="flex h-[100dvh] bg-surface">
      <section className="flex h-full w-1/2 min-w-0 flex-col border-r border-line">
        <div className="flex items-center justify-between gap-3 border-b border-line px-6 py-4">
          <div className="flex items-center gap-3">
            <BrandMark size="sm" />
            <p className="text-body font-medium text-ink">Assistent</p>
          </div>
          <button
            type="button"
            className="min-control text-body text-violet hover:underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet"
            onClick={() => {
              resetAiChat();
              transcriptRef.current = "";
              setInput("");
              setIsTyping(false);
              setBootError(null);
            }}
          >
            Neuer Chat
          </button>
        </div>
        <div className="border-b border-line px-6 py-3">
          {teamsLokal() ? (
            <LiveCallBar
              className="max-w-none"
              view={live.view}
              loaded={live.loaded}
              loginError={live.loginError}
              onStart={() => void live.start()}
              onStop={() => void live.stop()}
            />
          ) : null}
        </div>

        <ChatThread messages={messages} isTyping={isTyping} />

        <div className="border-t border-line p-4">
          {bootError ? (
            <p className="mb-2 text-body-sm text-status-danger">{bootError}</p>
          ) : null}
          <Composer
            value={input}
            onChange={setInput}
            rows={2}
            submitLabel="Senden"
            placeholder="Was soll ich ändern?"
            showAttach={false}
            onSubmit={(value) => void runAssistant(value)}
            disabled={isTyping}
          />
        </div>
      </section>

      <section className="flex h-full w-1/2 min-w-0 flex-col overflow-hidden px-6 py-6">
        {draft ? (
          <SummaryPreview
            calculation={draft}
            highlightedBausteinIds={highlights}
          />
        ) : (
          <p className="text-body text-ink-muted">Noch kein Entwurf.</p>
        )}
      </section>
    </div>
  );
}
