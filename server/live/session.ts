import { proposeWithAzure } from "../../lib/agent/azure";
import { mapAgentError, type AgentProposal, type AgentRequest } from "../../lib/agent/proposal";
import { pickLiveMeeting } from "../../lib/live/meeting";
import {
  appendSegments,
  renderTranscript,
  segmentFromPayload,
  type LiveSegment,
} from "../../lib/live/transcript";
import type { Seller } from "./auth";
import { sellerToken } from "./auth";
import { WorkIqClient } from "./workiq";

export const LIVE_INTERVAL_MS = 30_000;

export type LivePhase = "idle" | "connecting" | "listening" | "stopped" | "error";

export type LiveSnapshot = {
  status: LivePhase;
  meeting: string | null;
  error: string | null;
  segments: number;
  latest: string | null;
  busy: boolean;
};

type LiveListener = (
  event:
    | { type: "status"; snapshot: LiveSnapshot }
    | { type: "proposal"; proposal: AgentProposal },
) => void;

export class LiveCall {
  private status: LivePhase = "idle";
  private meeting: string | null = null;
  private error: string | null = null;
  private segments: LiveSegment[] = [];
  private listeners = new Set<LiveListener>();
  private abort: AbortController | null = null;
  private subscriptionId: string | null = null;
  private client: WorkIqClient | null = null;
  private timer: ReturnType<typeof setTimeout> | null = null;
  private proposing = false;
  private dirty = false;
  private generation = 0;
  private current: AgentRequest["current"] = { lines: [] };

  constructor(private readonly seller: Seller) {}

  snapshot(): LiveSnapshot {
    const last = this.segments.at(-1);
    return {
      status: this.status,
      meeting: this.meeting,
      error: this.error,
      segments: this.segments.length,
      latest: last ? `${last.speaker}: ${last.text}`.slice(0, 160) : null,
      busy: this.proposing,
    };
  }

  subscribe(listener: LiveListener): () => void {
    this.listeners.add(listener);
    listener({ type: "status", snapshot: this.snapshot() });
    return () => this.listeners.delete(listener);
  }

  setCurrent(current: AgentRequest["current"]) {
    this.current = current;
  }

  async start(current?: AgentRequest["current"]) {
    await this.teardown();
    const generation = ++this.generation;
    if (current) this.current = current;
    this.segments = [];
    this.meeting = null;
    this.setStatus("connecting", null);
    try {
      const token = await sellerToken(this.seller);
      if (generation !== this.generation) return;
      const client = new WorkIqClient(token);
      await client.connect();
      if (generation !== this.generation) return;
      const now = new Date();
      const meeting = pickLiveMeeting(await client.calendarEvents(now), now);
      if (!meeting) {
        throw new Error(
          "Im Kalender läuft gerade kein Teams-Meeting. Die Transkription muss im Call eingeschaltet sein.",
        );
      }
      const subscription = await client.subscribe(
        this.seller.oid,
        meeting.joinMeetingId,
        meeting.passcode,
      );
      if (generation !== this.generation) {
        await client.unsubscribe(subscription.id).catch(() => undefined);
        return;
      }
      this.client = client;
      this.subscriptionId = subscription.id;
      this.meeting = meeting.subject;
      this.abort = new AbortController();
      this.setStatus("listening", null);
      void this.readStream(client, subscription.streamUrl, generation);
    } catch (err) {
      if (generation !== this.generation) return;
      this.setStatus("error", failureMessage(err));
    }
  }

  async stop() {
    this.generation += 1;
    await this.teardown();
    this.setStatus("stopped", null);
  }

  private async readStream(client: WorkIqClient, url: string, generation: number) {
    try {
      for await (const event of client.stream(url, this.abort?.signal ?? new AbortController().signal)) {
        if (generation !== this.generation) return;
        if (event.event === "segment") {
          const segment = segmentFromPayload(tryParse(event.data));
          if (!segment) continue;
          const next = appendSegments(this.segments, [segment]);
          if (next.length === this.segments.length) continue;
          this.segments = next;
          this.dirty = true;
          this.schedule(generation);
          this.emitStatus();
        } else if (event.event === "terminated") {
          this.setStatus("stopped", "Das Transkript ist zu Ende.");
          return;
        } else if (event.event === "error") {
          this.setStatus("error", "Der Textstrom wurde unterbrochen.");
          return;
        }
      }
    } catch (err) {
      if (generation !== this.generation || isAbort(err)) return;
      this.setStatus("error", "Der Textstrom wurde unterbrochen.");
    }
  }

  private schedule(generation: number) {
    if (this.timer) return;
    this.timer = setTimeout(() => {
      this.timer = null;
      void this.flush(generation);
    }, LIVE_INTERVAL_MS);
  }

  private async flush(generation: number) {
    if (generation !== this.generation || !this.dirty || this.segments.length === 0) return;
    if (this.proposing) {
      this.schedule(generation);
      return;
    }
    this.dirty = false;
    this.proposing = true;
    this.emitStatus();
    try {
      const proposal = await proposeWithAzure({
        transcript: renderTranscript(this.segments),
        instruction: "Aktualisiere die Kalkulation aus dem laufenden Gespräch.",
        current: this.current,
      });
      if (generation !== this.generation) return;
      this.error = null;
      this.emit({ type: "proposal", proposal });
    } catch (err) {
      if (generation !== this.generation) return;
      this.error = mapAgentError(err).message;
      this.emitStatus();
    } finally {
      this.proposing = false;
      if (generation === this.generation) {
        this.emitStatus();
        if (this.dirty) this.schedule(generation);
      }
    }
  }

  private async teardown() {
    this.abort?.abort();
    this.abort = null;
    if (this.timer) clearTimeout(this.timer);
    this.timer = null;
    this.dirty = false;
    const client = this.client;
    const subscriptionId = this.subscriptionId;
    this.client = null;
    this.subscriptionId = null;
    if (client && subscriptionId) {
      await client.unsubscribe(subscriptionId).catch(() => undefined);
    }
  }

  private setStatus(status: LivePhase, error: string | null) {
    this.status = status;
    this.error = error;
    this.emitStatus();
  }

  private emitStatus() {
    this.emit({ type: "status", snapshot: this.snapshot() });
  }

  private emit(event: Parameters<LiveListener>[0]) {
    for (const listener of this.listeners) {
      try {
        listener(event);
      } catch {
        // Ein geschlossener Browser darf den Strom nicht stoppen.
      }
    }
  }
}

const calls = (() => {
  const root = globalThis as typeof globalThis & {
    __mcsLiveCalls?: Map<string, LiveCall>;
  };
  root.__mcsLiveCalls ??= new Map();
  return root.__mcsLiveCalls;
})();

export function liveCallFor(seller: Seller): LiveCall {
  const existing = calls.get(seller.id);
  if (existing) return existing;
  const created = new LiveCall(seller);
  calls.set(seller.id, created);
  return created;
}

function tryParse(text: string): unknown {
  try {
    return JSON.parse(text) as unknown;
  } catch {
    return null;
  }
}

function isAbort(err: unknown): boolean {
  return err instanceof Error && err.name === "AbortError";
}

function failureMessage(err: unknown): string {
  if (err instanceof Error && err.message && !/bearer|token|secret/i.test(err.message)) {
    return err.message;
  }
  return "Das Meeting konnte nicht übernommen werden.";
}
