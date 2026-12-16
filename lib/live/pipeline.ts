import { applyAgentProposal, type ApplyAgentResult } from "@/lib/agent/apply";
import { finishProposal } from "@/lib/agent/finish";
import {
  type AgentProposal,
  type AgentRequest,
  type Recognition,
} from "@/lib/agent/proposal";
import type { Calculation } from "@/lib/data/types";

export const TRANSCRIPT_INSTRUCTION =
  "Erstelle die Kalkulation aus dem Transkript.";

/** Dieselbe Anfrage wie beim Hochladen eines Transkripts. */
export function buildTranscriptRequest(
  transcript: string,
  current: AgentRequest["current"] | undefined,
  instruction: string = TRANSCRIPT_INSTRUCTION,
): AgentRequest {
  return {
    instruction,
    transcript: transcript.trim(),
    current: current ?? { lines: [] },
  };
}

export function resultFromTranscript(
  transcript: string,
  current: AgentRequest["current"] | undefined,
  calculation: Calculation,
  model: (request: AgentRequest) => {
    recognized: Recognition;
    mapped: AgentProposal;
  },
): { request: AgentRequest; proposal: AgentProposal; applied: ApplyAgentResult } {
  const request = buildTranscriptRequest(transcript, current);
  const heard = model(request);
  const proposal = finishProposal(heard.mapped, heard.recognized);
  return {
    request,
    proposal,
    applied: applyAgentProposal(calculation, proposal),
  };
}
