/** Entfernt Zugangsdaten und Tokens aus Texten, die geloggt werden dürfen. */
export function redact(text: string, secrets: readonly string[]): string {
  let out = text.replace(/\/\/[^/\s:@]+:[^@\s/]+@/g, "//[redacted]@");
  for (const secret of secrets) {
    if (secret.length === 0) continue;
    out = out.split(secret).join("[redacted]");
  }
  return out;
}

export function xmlFaultMessage(body: string): string {
  const tagged = body.match(/<(?:Message|message|faultstring|Reason)>([^<]*)<\//i);
  const fromTag = tagged?.[1]?.trim();
  if (fromTag) return fromTag;
  const plain = body.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
  return plain || "Marketplace-Antwort ist XML";
}

export function looksLikeXml(contentType: string | null, body: string): boolean {
  if (contentType?.toLowerCase().includes("xml")) return true;
  return body.trimStart().startsWith("<");
}
