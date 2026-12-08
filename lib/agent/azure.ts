import { AzureOpenAI } from "openai";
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
import {
  applyIncidentFacts,
  declinesOwnership,
  describeResult,
  ensureWanted,
  excludeNotFromUs,
  keepMentioned,
  openTopics,
  sanitizeAgentProposal,
  unmatchedWants,
} from "./validate";

function requireEnv(name: string): string {
  const value = process.env[name];
  if (!value) throw new Error(`missing_env:${name}`);
  return value;
}

function normalizeAzureEndpoint(raw: string): string {
  return raw
    .trim()
    .replace(/\/$/, "")
    .replace(/\/openai\/v1$/i, "")
    .replace(/\/openai$/i, "");
}

export type AgentTrace = {
  recognized: Recognition;
  /** Modellantwort vor der festen Nachbearbeitung. */
  mapped: AgentProposal;
  proposal: AgentProposal;
};

function azureClient(): AzureOpenAI {
  return new AzureOpenAI({
    endpoint: normalizeAzureEndpoint(requireEnv("AZURE_OPENAI_ENDPOINT")),
    apiKey: requireEnv("AZURE_OPENAI_API_KEY"),
    apiVersion: process.env.AZURE_OPENAI_API_VERSION ?? "2025-04-01-preview",
    timeout: 60_000,
  });
}

/** Dieselbe Nachbearbeitung wie im produktiven Aufruf. */
export function finishProposal(
  mapped: AgentProposal,
  recognized: Recognition,
): AgentProposal {
  const mentioned = keepMentioned(mapped, recognized.wants);
  const excluded = excludeNotFromUs(mentioned, recognized.notFromUs);
  const wanted = ensureWanted(
    excluded.proposal,
    recognized.wants,
    recognized.notFromUs,
  );
  const clean = sanitizeAgentProposal(wanted);
  const incidentDeclined = [
    ...recognized.incidentDeclined,
    ...recognized.notFromUs.filter((entry) => !declinesOwnership(entry)),
  ];
  const withIncident = applyIncidentFacts(
    clean.proposal,
    recognized.incidentWants,
    incidentDeclined,
  );
  const missing = openTopics(
    [
      ...withIncident.missing,
      ...recognized.unclear,
      ...unmatchedWants(recognized.wants, withIncident.changes),
    ],
    withIncident.changes,
  ).filter((item, index, all) => item && all.indexOf(item) === index);
  const proposal = { ...withIncident, missing, userCount: recognized.userCount };
  return {
    ...proposal,
    reply: describeResult(proposal, [...excluded.notes, ...clean.notes]),
  };
}

export async function proposeWithAzure(
  input: AgentRequest,
): Promise<AgentProposal> {
  const trace = await proposeWithAzureTrace(input);
  return trace.proposal;
}

export async function proposeWithAzureTrace(
  input: AgentRequest,
): Promise<AgentTrace> {
  const parsed = agentRequestSchema.parse(input);
  const instruction = parsed.instruction?.trim() ?? "";
  const transcript = parsed.transcript?.trim() ?? "";
  if (!instruction && !transcript) throw new Error("empty_request");

  const client = azureClient();
  const deployment = requireEnv("AZURE_OPENAI_DEPLOYMENT");
  const userParts: string[] = [];
  if (transcript) userParts.push(`Transkript:\n${transcript}`);
  if (instruction) userParts.push(`Anweisung:\n${instruction}`);
  userParts.push(`Aktueller Zustand (JSON):\n${JSON.stringify(parsed.current)}`);
  const source = userParts.join("\n\n");

  const heard = await completeJson(
    client,
    deployment,
    recognitionSchema,
    "recognition",
    buildRecognitionPrompt(),
    source,
  );
  const recognized = correctRecognition(`${transcript}\n${instruction}`, heard);
  const mapped = await mapFacts(client, deployment, recognized);
  return {
    recognized,
    mapped,
    proposal: finishProposal(mapped, recognized),
  };
}

/** Zuordnung bei vorgegebenen Fakten. Misst den Katalogschritt ohne das Hören. */
export async function mapFactsWithAzure(
  facts: Recognition,
): Promise<AgentTrace> {
  const client = azureClient();
  const deployment = requireEnv("AZURE_OPENAI_DEPLOYMENT");
  const mapped = await mapFacts(client, deployment, facts);
  return {
    recognized: facts,
    mapped,
    proposal: finishProposal(mapped, facts),
  };
}

function mapFacts(
  client: AzureOpenAI,
  deployment: string,
  facts: Recognition,
): Promise<AgentProposal> {
  return completeJson(
    client,
    deployment,
    agentProposalSchema,
    "agent_proposal",
    buildAgentSystemPrompt(),
    `Fakten (JSON):\n${JSON.stringify(facts)}`,
  );
}

async function completeJson<T>(
  client: AzureOpenAI,
  deployment: string,
  schema: ZodType<T>,
  schemaName: string,
  systemPrompt: string,
  userContent: string,
): Promise<T> {
  const completion = await client.chat.completions.create({
    model: deployment,
    messages: [
      { role: "system", content: systemPrompt },
      { role: "user", content: userContent },
    ],
    response_format: zodResponseFormat(
      schema as Parameters<typeof zodResponseFormat>[0],
      schemaName,
    ),
  });
  const content = completion.choices[0]?.message?.content;
  if (!content) throw new Error("empty_completion");
  return schema.parse(JSON.parse(content)) as T;
}
