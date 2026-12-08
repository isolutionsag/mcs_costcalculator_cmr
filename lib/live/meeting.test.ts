import { describe, expect, it } from "vitest";
import {
  eventInstant,
  joinTargetFromEvent,
  parseJoinTarget,
  pickLiveMeeting,
} from "./meeting";

describe("Teams-Meeting", () => {
  it("liest Meeting-ID und Passcode aus dem Join-Link", () => {
    expect(
      parseJoinTarget(
        "https://teams.microsoft.com/meet/264556145032712?p=Em3VJ7sB",
      ),
    ).toEqual({
      joinMeetingId: "264556145032712",
      passcode: "Em3VJ7sB",
    });
  });

  it("liest den Link auch aus dem Einladungstext", () => {
    expect(
      joinTargetFromEvent({
        body: {
          content:
            'href="https://teams.microsoft.com/meet/99?p=Abc&amp;anon=true"',
        },
      }),
    ).toEqual({ joinMeetingId: "99", passcode: "Abc" });
  });

  it("rechnet die Schweizer Zeit auf UTC um", () => {
    expect(
      eventInstant({
        dateTime: "2026-12-08T11:00:00.0000000",
        timeZone: "W. Europe Standard Time",
      }),
    ).toBe(Date.parse("2026-12-08T10:00:00Z"));
  });

  it("nimmt das Meeting, das jetzt läuft", () => {
    const now = new Date("2026-12-08T10:30:00Z");
    const picked = pickLiveMeeting(
      [
        {
          subject: "Vorbei",
          start: { dateTime: "2026-12-08T08:00:00Z" },
          end: { dateTime: "2026-12-08T09:00:00Z" },
          onlineMeeting: {
            joinUrl: "https://teams.microsoft.com/meet/1?p=Alt",
          },
        },
        {
          subject: "Kosten",
          start: { dateTime: "2026-12-08T10:00:00Z" },
          end: { dateTime: "2026-12-08T11:00:00Z" },
          onlineMeeting: {
            joinUrl: "https://teams.microsoft.com/meet/2?p=Jetzt",
          },
        },
      ],
      now,
    );
    expect(picked?.subject).toBe("Kosten");
    expect(picked?.joinMeetingId).toBe("2");
  });
});
