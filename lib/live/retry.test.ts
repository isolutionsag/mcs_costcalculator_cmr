import { describe, expect, it } from "vitest";
import { nextChunkAttempt, retryAfterMs } from "./retry";
import { postTranscriptChunk } from "./transcribe-client";

describe("nextChunkAttempt", () => {
  it("wiederholt einen Fehler einmal und überspringt ihn danach", () => {
    expect(nextChunkAttempt({ status: 500, attempt: 0 })).toEqual({
      action: "retry",
      waitMs: 0,
    });
    expect(nextChunkAttempt({ status: 500, attempt: 1 })).toEqual({
      action: "skip",
    });
    expect(nextChunkAttempt({ status: 0, attempt: 1 })).toEqual({
      action: "skip",
    });
  });

  it("wartet bei 429 und versucht es dann erneut", () => {
    expect(
      nextChunkAttempt({
        status: 429,
        attempt: 0,
        retryAfterHeader: "3",
      }),
    ).toEqual({ action: "retry", waitMs: 3_000 });
    expect(retryAfterMs(null, 0)).toBe(2_000);
    expect(nextChunkAttempt({ status: 429, attempt: 1 })).toEqual({
      action: "skip",
    });
  });
});

describe("postTranscriptChunk", () => {
  function json(status: number, body: unknown, retryAfter?: string) {
    return new Response(JSON.stringify(body), {
      status,
      headers: {
        "content-type": "application/json",
        ...(retryAfter ? { "retry-after": retryAfter } : {}),
      },
    });
  }

  it("holt ein Stück nach einem Fehler noch einmal", async () => {
    const statuses = [500, 200];
    let calls = 0;
    const result = await postTranscriptChunk(new Blob(["a"], { type: "audio/webm" }), {
      fetchImpl: async () => {
        const status = statuses[calls] ?? 500;
        calls += 1;
        return status === 200
          ? json(200, { text: "weiter" })
          : json(500, { message: "nein" });
      },
      sleep: async () => undefined,
    });
    expect(calls).toBe(2);
    expect(result).toEqual({ ok: true, text: "weiter" });
  });

  it("überspringt das Stück nach dem zweiten Fehler", async () => {
    let calls = 0;
    const result = await postTranscriptChunk(new Blob(["a"], { type: "audio/webm" }), {
      fetchImpl: async () => {
        calls += 1;
        return json(502, { message: "weg" });
      },
      sleep: async () => undefined,
    });
    expect(calls).toBe(2);
    expect(result).toEqual({ ok: false, skipped: true });
  });

  it("wartet die 429 ab und sendet das Stück erneut", async () => {
    const waits: number[] = [];
    let calls = 0;
    const result = await postTranscriptChunk(new Blob(["a"], { type: "audio/webm" }), {
      fetchImpl: async () => {
        calls += 1;
        if (calls === 1) return json(429, { message: "ausgelastet" }, "2");
        return json(200, { text: "hallo" });
      },
      sleep: async (ms) => {
        waits.push(ms);
      },
    });
    expect(waits).toEqual([2_000]);
    expect(calls).toBe(2);
    expect(result).toEqual({ ok: true, text: "hallo" });
  });
});
