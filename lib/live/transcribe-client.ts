import { nextChunkAttempt } from "./retry";

export type ChunkPostResult =
  | { ok: true; text: string }
  | { ok: false; skipped: true };

/**
 * Schickt ein Tonstück an den lokalen Proxy.
 * Ein Fehler wird einmal wiederholt, 429 erst nach dem Warten.
 * Danach wird das Stück übersprungen.
 */
export async function postTranscriptChunk(
  blob: Blob,
  deps?: {
    fetchImpl?: typeof fetch;
    sleep?: (ms: number) => Promise<void>;
  },
): Promise<ChunkPostResult> {
  const fetchImpl = deps?.fetchImpl ?? fetch;
  const sleep = deps?.sleep ?? ((ms: number) => new Promise((resolve) => setTimeout(resolve, ms)));
  let attempt = 0;
  for (;;) {
    let response: Response;
    try {
      response = await fetchImpl("/api/transcribe", {
        method: "POST",
        headers: { "content-type": blob.type || "audio/webm" },
        body: blob,
      });
    } catch {
      const decision = nextChunkAttempt({ status: 0, attempt });
      if (decision.action === "skip") return { ok: false, skipped: true };
      attempt += 1;
      if (decision.waitMs > 0) await sleep(decision.waitMs);
      continue;
    }
    if (response.ok) {
      let text: string;
      try {
        const payload = (await response.json()) as { text?: unknown };
        text = typeof payload.text === "string" ? payload.text : "";
      } catch {
        text = "";
      }
      return { ok: true, text };
    }
    const decision = nextChunkAttempt({
      status: response.status,
      attempt,
      retryAfterHeader: response.headers.get("retry-after"),
    });
    if (decision.action === "skip") return { ok: false, skipped: true };
    attempt += 1;
    if (decision.waitMs > 0) await sleep(decision.waitMs);
  }
}
