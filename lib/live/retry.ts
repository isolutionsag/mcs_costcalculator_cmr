/** Ein Fehlschlag wird einmal wiederholt. Beim zweiten Fehlschlag fällt das Stück weg. */
export function nextChunkAttempt(input: {
  status: number;
  attempt: number;
  retryAfterHeader?: string | null;
}): { action: "retry"; waitMs: number } | { action: "skip" } {
  if (input.attempt >= 1) return { action: "skip" };
  if (input.status === 429) {
    return {
      action: "retry",
      waitMs: retryAfterMs(input.retryAfterHeader, input.attempt),
    };
  }
  return { action: "retry", waitMs: 0 };
}

/** Retry-After in Millisekunden, sonst 2s, höchstens 30s. */
export function retryAfterMs(
  header: string | null | undefined,
  attempt: number,
  nowMs = Date.now(),
): number {
  const fallback = Math.min(30_000, 2_000 * 2 ** attempt);
  if (!header) return fallback;
  const seconds = Number(header);
  if (Number.isFinite(seconds) && seconds >= 0) {
    return Math.min(30_000, Math.round(seconds * 1000));
  }
  const when = Date.parse(header);
  if (Number.isNaN(when)) return fallback;
  return Math.min(30_000, Math.max(0, when - nowMs));
}
