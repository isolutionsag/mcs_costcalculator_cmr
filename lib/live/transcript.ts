export type LiveSegment = {
  at: string;
  speaker: string;
  text: string;
};

export type SseEvent = {
  event: string;
  data: string;
};

export function segmentKey(segment: LiveSegment): string {
  return `${segment.at.slice(0, 19)}|${segment.speaker}|${segment.text}`;
}

export function appendSegments(
  existing: LiveSegment[],
  incoming: LiveSegment[],
): LiveSegment[] {
  const seen = new Set(existing.map(segmentKey));
  const next = [...existing];
  for (const segment of incoming) {
    const text = segment.text.trim();
    if (!text) continue;
    const clean = { ...segment, text };
    const key = segmentKey(clean);
    if (seen.has(key)) continue;
    seen.add(key);
    next.push(clean);
  }
  return next;
}

export function renderTranscript(segments: LiveSegment[]): string {
  return segments
    .map((segment) => `${segment.speaker}: ${segment.text}`)
    .join("\n");
}

export function pullSseEvents(buffer: string): {
  events: SseEvent[];
  rest: string;
} {
  const chunks = buffer.split(/\r?\n\r?\n/);
  const rest = chunks.pop() ?? "";
  const events: SseEvent[] = [];
  for (const chunk of chunks) {
    if (!chunk.trim()) continue;
    let event = "message";
    const data: string[] = [];
    for (const line of chunk.split(/\r?\n/)) {
      if (line.startsWith(":")) continue;
      if (line.startsWith("event:")) event = line.slice(6).trim();
      else if (line.startsWith("data:")) data.push(line.slice(5).trim());
    }
    if (data.length > 0) events.push({ event, data: data.join("\n") });
  }
  return { events, rest };
}

export function segmentFromPayload(payload: unknown): LiveSegment | null {
  if (!payload || typeof payload !== "object") return null;
  const root = payload as {
    liveCaptionDataV2?: { transcriptData?: TranscriptData };
    transcriptData?: TranscriptData;
  };
  const data = root.liveCaptionDataV2?.transcriptData ?? root.transcriptData;
  if (!data?.text?.trim()) return null;
  return {
    at: data.audioCaptureTime ?? data.audioCaptureDateTime ?? "",
    speaker: data.speaker?.user?.displayName?.trim() || "Unbekannt",
    text: data.text.trim(),
  };
}

type TranscriptData = {
  audioCaptureTime?: string;
  audioCaptureDateTime?: string;
  text?: string;
  speaker?: { user?: { displayName?: string | null } | null } | null;
};

export function subscriptionFrom(
  payload: unknown,
): { id: string; streamUrl: string } | null {
  const record = payload as {
    data?: unknown;
    id?: unknown;
    activities?: {
      transcript?: { transport?: { url?: unknown } };
    };
  };
  const candidates = [payload, record?.data];
  for (const candidate of candidates) {
    if (!candidate || typeof candidate !== "object") continue;
    const item = candidate as typeof record;
    const url = item.activities?.transcript?.transport?.url;
    if (typeof item.id === "string" && typeof url === "string") {
      return { id: item.id, streamUrl: absoluteStream(url) };
    }
  }
  return null;
}

export function absoluteStream(url: string): string {
  if (url.startsWith("https://")) return url;
  const path = url.startsWith("/") ? url : `/${url}`;
  return `https://workiq.svc.cloud.microsoft${path}`;
}

export function eventsFromFetch(payload: unknown): GraphEventLike[] {
  const found: GraphEventLike[] = [];
  const visit = (node: unknown) => {
    if (!node || typeof node !== "object") return;
    if (Array.isArray(node)) {
      for (const item of node) visit(item);
      return;
    }
    const record = node as GraphEventLike & { value?: unknown };
    if (record.start && (record.subject || record.onlineMeeting || record.body)) {
      found.push(record);
    }
    if ("value" in record) visit(record.value);
  };
  visit(payload);
  return found;
}

type GraphEventLike = {
  subject?: string;
  start?: { dateTime?: string; timeZone?: string };
  onlineMeeting?: { joinUrl?: string | null } | null;
  body?: { content?: string | null } | null;
};
