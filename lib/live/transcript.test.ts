import { describe, expect, it } from "vitest";
import {
  appendSegments,
  pullSseEvents,
  renderTranscript,
  segmentFromPayload,
  subscriptionFrom,
} from "./transcript";

describe("Live-Transkript", () => {
  it("hängt einen Abschnitt an und überspringt dieselbe Zeile", () => {
    const first = appendSegments(
      [],
      [{ at: "2026-12-08T10:00:00.123Z", speaker: "Loosli", text: "455 User" }],
    );
    const second = appendSegments(first, [
      { at: "2026-12-08T10:00:00.123Z", speaker: "Loosli", text: "455 User" },
      { at: "2026-12-08T10:00:20.000Z", speaker: "Bohli", text: "Mhm" },
    ]);
    expect(renderTranscript(second)).toBe("Loosli: 455 User\nBohli: Mhm");
  });

  it("liest einen Live-Abschnitt und das Abo", () => {
    expect(
      segmentFromPayload({
        kind: "LiveCaptionDataV2",
        liveCaptionDataV2: {
          transcriptData: {
            audioCaptureTime: "2026-12-08T10:00:00.000Z",
            speaker: { user: { displayName: "Fabian" } },
            text: "Wir betreiben Intune selber.",
          },
        },
      })?.text,
    ).toBe("Wir betreiben Intune selber.");

    expect(
      subscriptionFrom({
        statusCode: 201,
        data: {
          id: "abo-1",
          activities: {
            transcript: { transport: { url: "/mcp/streams?t=abc" } },
          },
        },
      }),
    ).toEqual({
      id: "abo-1",
      streamUrl: "https://workiq.svc.cloud.microsoft/mcp/streams?t=abc",
    });
  });

  it("trennt SSE-Abschnitte vom Rest", () => {
    const pulled = pullSseEvents(
      'event: status\ndata: {"state":"connected"}\n\n: ping\n\nevent: segment\ndata: {"text":"Hallo"}\n\nrest',
    );
    expect(pulled.events.map((item) => item.event)).toEqual([
      "status",
      "segment",
    ]);
    expect(pulled.rest).toBe("rest");
  });
});
