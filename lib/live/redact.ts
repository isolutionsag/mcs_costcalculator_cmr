/** Entfernt Schlüssel und api-key-Header aus Text, der ins Log oder in eine Antwort ginge. */
export function redactSecrets(text: string, secrets: readonly string[]): string {
  let out = text.replace(/api-key\s*[:=]\s*\S+/gi, "api-key=[redacted]");
  for (const secret of secrets) {
    if (secret && secret.length >= 8) out = out.split(secret).join("[redacted]");
  }
  return out;
}
