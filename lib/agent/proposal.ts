import { ZodError, z } from "zod";

const changeSchema = z.object({
  id: z.string(),
  included: z.boolean(),
  quantity: z.number().int().nonnegative().nullable(),
  incidentManagement: z.boolean().nullable(),
  selectedOptionId: z.string().nullable(),
});

/** Strikt für Azure Structured Outputs: jedes Feld required, Lücken als null. */
export const agentProposalSchema = z.object({
  reply: z.string(),
  customer: z.string().nullable(),
  contactPerson: z.string().nullable(),
  projectName: z.string().nullable(),
  userCount: z.number().int().nonnegative().nullable(),
  licenseMode: z.enum(["profit", "npo"]).nullable(),
  changes: z.array(changeSchema),
  missing: z.array(z.string()),
});

/** Erster Schritt: Fakten, noch ohne Katalog-IDs. */
export const recognitionSchema = z.object({
  customer: z.string().nullable(),
  contactPerson: z.string().nullable(),
  projectName: z.string().nullable(),
  userCount: z
    .number()
    .int()
    .nonnegative()
    .nullable()
    .describe(
      "Personen mit betreutem Arbeitsplatz. «450, äh, 5» ist 455. Nicht: IT-Team, Mitarbeitende ohne Computer, nur ein Login ohne PC, Bewohner, Anzahl Heime oder Kunden, Jahre, Budget.",
    ),
  licenseMode: z.enum(["profit", "npo"]).nullable(),
  wants: z.array(z.string()),
  notFromUs: z.array(z.string()),
  incidentWants: z
    .array(z.string())
    .describe(
      "Wo Störungsinformation oder Incident gewollt ist. Leer, wenn das niemand sagt.",
    ),
  incidentDeclined: z
    .array(z.string())
    .describe(
      "Wo Störungsinformation oder Incident ausdrücklich nicht gewollt ist. Leer, wenn das niemand sagt.",
    ),
  unclear: z.array(z.string()),
});

export const agentRequestSchema = z.object({
  instruction: z.string().max(200_000).optional(),
  transcript: z.string().max(200_000).optional(),
  current: z
    .object({
      customer: z.string().max(500).optional(),
      contactPerson: z.string().max(500).optional(),
      projectName: z.string().max(500).optional(),
      userCount: z.number().int().nonnegative().nullable().optional(),
      lines: z
        .array(
          z.object({
            id: z.string(),
            quantity: z.number().optional(),
            incidentManagement: z.boolean().nullable().optional(),
            selectedOptionId: z.string().nullable().optional(),
          }),
        )
        .max(500)
        .optional()
        .default([]),
    })
    .optional()
    .default({ lines: [] }),
});

export type AgentProposal = z.infer<typeof agentProposalSchema>;
export type AgentRequest = z.infer<typeof agentRequestSchema>;
export type Recognition = z.infer<typeof recognitionSchema>;

export function mapAgentError(err: unknown): { status: number; message: string } {
  if (err instanceof ZodError) {
    return {
      status: 502,
      message: "Modellantwort ungültig. Bitte erneut versuchen.",
    };
  }
  const message = err instanceof Error ? err.message : "";
  const statusCode =
    typeof err === "object" &&
    err &&
    "status" in err &&
    typeof (err as { status?: unknown }).status === "number"
      ? (err as { status: number }).status
      : undefined;

  if (message === "too_large") {
    return { status: 413, message: "Transkript ist zu lang." };
  }
  if (message === "invalid_json" || message === "empty_request") {
    return { status: 400, message: "Anfrage ist unvollständig." };
  }
  if (statusCode === 429 || /429|rate|quota/i.test(message)) {
    return { status: 429, message: "Agent ausgelastet, bitte später erneut." };
  }
  if (
    statusCode === 401 ||
    statusCode === 403 ||
    /401|403|unauthorized|forbidden|missing_env/i.test(message)
  ) {
    return { status: 403, message: "Zugang zu Azure OpenAI fehlt." };
  }
  if (/timeout|aborted|ETIMEDOUT/i.test(message)) {
    return { status: 504, message: "Zeitüberschreitung beim Agent." };
  }
  if (/Zod|structured outputs|invalid_type|empty_completion/i.test(message)) {
    return {
      status: 502,
      message: "Modellantwort ungültig. Bitte erneut versuchen.",
    };
  }
  if (
    statusCode === 404 ||
    /deployment.*does not exist|Resource not found/i.test(message)
  ) {
    return {
      status: 404,
      message: "Azure-Deployment nicht gefunden.",
    };
  }
  return { status: 500, message: "Agent-Aufruf fehlgeschlagen." };
}
