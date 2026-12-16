/** Resource-URL ohne /openai oder /openai/v1, damit Deployment-Pfade stabil bleiben. */
export function normalizeAzureEndpoint(raw: string): string {
  return raw
    .trim()
    .replace(/\/$/, "")
    .replace(/\/openai\/v1$/i, "")
    .replace(/\/openai$/i, "");
}

/** Chat-Deployment. Der alte Name bleibt gültig, solange der neue leer ist. */
export function chatDeploymentName(
  env: Record<string, string | undefined> = process.env,
): string {
  const value =
    env.AZURE_OPENAI_CHAT_DEPLOYMENT?.trim() ||
    env.AZURE_OPENAI_DEPLOYMENT?.trim();
  if (!value) throw new Error("missing_env:AZURE_OPENAI_CHAT_DEPLOYMENT");
  return value;
}

export function whisperDeploymentName(
  env: Record<string, string | undefined> = process.env,
): string {
  const value = env.AZURE_OPENAI_WHISPER_DEPLOYMENT?.trim();
  if (!value) throw new Error("missing_env:AZURE_OPENAI_WHISPER_DEPLOYMENT");
  return value;
}
