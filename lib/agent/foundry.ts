import { zodResponseFormat } from "openai/helpers/zod";
import type { ZodType } from "zod";
import { buildAgentSystemPrompt, buildRecognitionPrompt } from "./catalog";
import { correctRecognition } from "./hearing";
import {
  agentProposalSchema,
  agentRequestSchema,
  recognitionSchema,
  type AgentProposal,
  type AgentRequest,
  type Recognition,
} from "./proposal";
import { finishProposal } from "./finish";

/** Deployment-Name auf loandelessert-3066-resource. Der Schlüssel bleibt in der Verbindung. */
export const FOUNDRY_MODEL = "mcs-agent";
const API_VERSION = "2025-04-01-preview";

type ChatService = {
  ChatCompletion: (
    apiVersion?: string,
    body?: {
      model?: string;
      temperature?: number;
      messages?: Array<{ role?: string; content?: Array<Record<string, unknown>> }>;
      response_format?: unknown;
    },
  ) => Promise<{
    success: boolean;
    error?: unknown;
    data?: { choices?: Array<{ message?: { content?: string } }> };
  }>;
};

function failureText(error: unknown): string {
  if (error instanceof Error && error.message) return error.message;
  if (typeof error === "string" && error) return error;
  if (error && typeof error === "object" && "message" in error) {
    const message = (error as { message?: unknown }).message;
    if (typeof message === "string" && message) return message;
  }
  try {
    return JSON.stringify(error);
  } catch {
    return "Zugang zu Azure OpenAI fehlt.";
  }
}

async function chatService(): Promise<ChatService> {
  const loaded = await import(
    "../../generated/services/AzureAIFoundryInferenceService"
  );
  return loaded.AzureAIFoundryInferenceService as ChatService;
}

async function completeJson<T>(
  service: ChatService,
  schema: ZodType<T>,
  schemaName: string,
  systemPrompt: string,
  userContent: string,
): Promise<T> {
  const result = await service.ChatCompletion(API_VERSION, {
    model: FOUNDRY_MODEL,
    temperature: 0,
    messages: [
      {
        role: "system",
        content: [{ type: "text", text: systemPrompt }],
      },
      {
        role: "user",
        content: [{ type: "text", text: userContent }],
      },
    ],
    response_format: zodResponseFormat(
      schema as Parameters<typeof zodResponseFormat>[0],
      schemaName,
    ),
  });
  if (!result.success) throw new Error(failureText(result.error));
  const content = result.data?.choices?.[0]?.message?.content;
  if (!content) throw new Error("empty_completion");
  return schema.parse(JSON.parse(content)) as T;
}

/** Dieselbe Kalkulation wie der lokale Server, über die Foundry-Verbindung der App. */
export async function proposeWithFoundry(
  input: AgentRequest,
): Promise<AgentProposal> {
  const parsed = agentRequestSchema.parse(input);
  const instruction = parsed.instruction?.trim() ?? "";
  const transcript = parsed.transcript?.trim() ?? "";
  if (!instruction && !transcript) throw new Error("empty_request");

  const service = await chatService();
  const userParts: string[] = [];
  if (transcript) userParts.push(`Transkript:\n${transcript}`);
  if (instruction) userParts.push(`Anweisung:\n${instruction}`);
  userParts.push(`Aktueller Zustand (JSON):\n${JSON.stringify(parsed.current)}`);

  const heard = await completeJson(
    service,
    recognitionSchema,
    "recognition",
    buildRecognitionPrompt(),
    userParts.join("\n\n"),
  );
  const recognized: Recognition = correctRecognition(
    `${transcript}\n${instruction}`,
    heard,
  );
  const mapped = await completeJson(
    service,
    agentProposalSchema,
    "agent_proposal",
    buildAgentSystemPrompt(),
    `Fakten (JSON):\n${JSON.stringify(recognized)}`,
  );
  return finishProposal(mapped, recognized);
}

/** Dieselbe Foundry-Verbindung wie die Kalkulation, mit einem anderen Schema. */
export async function completeWithFoundry<T>(
  schema: ZodType<T>,
  schemaName: string,
  systemPrompt: string,
  userContent: string,
): Promise<T> {
  return completeJson(await chatService(), schema, schemaName, systemPrompt, userContent);
}
