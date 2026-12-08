import type { GraphEvent } from "../../lib/live/meeting";
import {
  eventsFromFetch,
  pullSseEvents,
  subscriptionFrom,
  type SseEvent,
} from "../../lib/live/transcript";

const MCP = "https://workiq.svc.cloud.microsoft/mcp";

export class WorkIqClient {
  private sessionId = "";
  private nextId = 1;

  constructor(private readonly token: string) {}

  async connect() {
    const started = await this.rpc({
      jsonrpc: "2.0",
      id: this.nextId++,
      method: "initialize",
      params: {
        protocolVersion: "2025-06-18",
        capabilities: {},
        clientInfo: { name: "mcs-costcalculator", version: "0.4.0" },
      },
    });
    if (started.sessionId) this.sessionId = started.sessionId;
    await this.rpc({
      jsonrpc: "2.0",
      method: "notifications/initialized",
    });
  }

  async calendarEvents(now: Date): Promise<GraphEvent[]> {
    const start = new Date(now.getTime() - 4 * 60 * 60_000).toISOString();
    const end = new Date(now.getTime() + 4 * 60 * 60_000).toISOString();
    const entityUrl =
      "/me/calendarView?startDateTime=" +
      encodeURIComponent(start) +
      "&endDateTime=" +
      encodeURIComponent(end) +
      "&$select=subject,onlineMeeting,body,start,end&$top=20";
    const payload = await this.tool("fetch", { entityUrls: [entityUrl] });
    return eventsFromFetch(payload) as GraphEvent[];
  }

  async subscribe(userId: string, joinMeetingId: string, passcode: string) {
    const payload = await this.tool("create_entity", {
      parentUrl: "/copilot/communications/realtimeActivityFeed/multiActivitySubscriptions",
      jsonBody: {
        "@odata.type": "#microsoft.graph.multiActivitySubscription",
        userId,
        meetingInfo: {
          "@odata.type": "#microsoft.graph.joinMeetingIdMeetingInfo",
          joinMeetingId,
          passcode,
        },
        activities: {
          transcript: { "@odata.type": "#microsoft.graph.transcriptActivity" },
        },
      },
    });
    const subscription = subscriptionFrom(payload);
    if (!subscription) {
      throw new Error("Teams hat keinen Textstrom für dieses Meeting geliefert.");
    }
    return subscription;
  }

  async unsubscribe(subscriptionId: string) {
    await this.tool("delete_entity", {
      entityUrl: `/copilot/communications/realtimeActivityFeed/multiActivitySubscriptions/${subscriptionId}`,
    });
  }

  async *stream(url: string, signal: AbortSignal): AsyncGenerator<SseEvent> {
    const response = await fetch(url, {
      headers: {
        authorization: `Bearer ${this.token}`,
        accept: "text/event-stream",
        "mcp-protocol-version": "2025-06-18",
      },
      signal,
    });
    if (!response.ok || !response.body) {
      throw new Error("Der Textstrom von Teams ist nicht erreichbar.");
    }
    const reader = response.body.getReader();
    const decoder = new TextDecoder();
    let buffer = "";
    try {
      while (!signal.aborted) {
        const chunk = await reader.read();
        if (chunk.done) return;
        buffer += decoder.decode(chunk.value, { stream: true });
        const pulled = pullSseEvents(buffer);
        buffer = pulled.rest;
        for (const event of pulled.events) yield event;
      }
    } finally {
      reader.releaseLock();
    }
  }

  private async tool(name: string, args: unknown): Promise<unknown> {
    const reply = await this.rpc({
      jsonrpc: "2.0",
      id: this.nextId++,
      method: "tools/call",
      params: { name, arguments: args },
    });
    return unwrapTool(reply.message);
  }

  private async rpc(body: unknown): Promise<{ sessionId: string; message: unknown }> {
    const headers: Record<string, string> = {
      authorization: `Bearer ${this.token}`,
      "content-type": "application/json",
      accept: "application/json, text/event-stream",
      "mcp-protocol-version": "2025-06-18",
    };
    if (this.sessionId) headers["mcp-session-id"] = this.sessionId;
    const response = await fetch(MCP, {
      method: "POST",
      headers,
      body: JSON.stringify(body),
    });
    const sessionId = response.headers.get("mcp-session-id") ?? this.sessionId;
    if (sessionId) this.sessionId = sessionId;
    const message = await readMcpMessage(response);
    if (!response.ok) {
      throw new Error("Work IQ ist nicht erreichbar.");
    }
    return { sessionId, message };
  }
}

function unwrapTool(message: unknown): unknown {
  const rpc = message as {
    error?: { message?: string };
    result?: { isError?: boolean; content?: Array<{ text?: string }> };
  };
  if (rpc.error) {
    throw new Error(safeWorkIqMessage(rpc.error.message));
  }
  const text = (rpc.result?.content ?? [])
    .map((item) => item.text ?? "")
    .filter(Boolean)
    .join("\n");
  const parsed = text ? tryJson(text) : rpc.result;
  if (rpc.result?.isError) {
    const record = parsed as { message?: string; upstream?: string } | null;
    throw new Error(workIqFailure(record?.upstream, record?.message));
  }
  return parsed ?? message;
}

function workIqFailure(upstream: string | undefined, message: string | undefined): string {
  if (upstream === "9001") {
    return "Das Meeting ist noch nicht live oder die Transkription ist aus.";
  }
  if (upstream === "8501") {
    return "Das Meeting wurde nicht gefunden. Prüfe Meeting-ID und Passcode.";
  }
  return safeWorkIqMessage(message);
}

function safeWorkIqMessage(message: string | undefined): string {
  if (!message || message.length > 180 || /bearer|token|secret/i.test(message)) {
    return "Teams hat den Textstrom abgelehnt.";
  }
  return message;
}

function tryJson(text: string): unknown {
  try {
    return JSON.parse(text) as unknown;
  } catch {
    return text;
  }
}

async function readMcpMessage(response: Response): Promise<unknown> {
  const type = response.headers.get("content-type") ?? "";
  if (!type.includes("text/event-stream")) {
    return response.json();
  }
  const text = await response.text();
  const pulled = pullSseEvents(`${text}\n\n`);
  const data = pulled.events.at(-1)?.data;
  if (!data) return {};
  return tryJson(data);
}
