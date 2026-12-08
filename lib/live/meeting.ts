export type JoinTarget = {
  joinMeetingId: string;
  passcode: string;
};

export type GraphEvent = {
  subject?: string;
  start?: { dateTime?: string; timeZone?: string };
  end?: { dateTime?: string; timeZone?: string };
  onlineMeeting?: { joinUrl?: string | null } | null;
  body?: { content?: string | null } | null;
};

export type LiveMeeting = JoinTarget & {
  subject: string;
  startMs: number;
};

const ZONE_BY_WINDOWS: Record<string, string> = {
  UTC: "UTC",
  "W. Europe Standard Time": "Europe/Zurich",
  "Romance Standard Time": "Europe/Paris",
  "Central Europe Standard Time": "Europe/Zurich",
  "GMT Standard Time": "Europe/London",
};

export function parseJoinTarget(joinUrl: string): JoinTarget | null {
  const cleaned = joinUrl.replace(/&amp;/g, "&").trim();
  let url: URL;
  try {
    url = new URL(cleaned);
  } catch {
    return null;
  }
  const id = url.pathname.match(/\/meet\/(\d+)\/?$/)?.[1];
  const passcode = url.searchParams.get("p");
  if (!id || !passcode) return null;
  return { joinMeetingId: id, passcode };
}

export function joinTargetFromEvent(event: GraphEvent): JoinTarget | null {
  const direct = event.onlineMeeting?.joinUrl
    ? parseJoinTarget(event.onlineMeeting.joinUrl)
    : null;
  if (direct) return direct;
  const html = event.body?.content ?? "";
  const match = html.match(/https:\/\/teams\.microsoft\.com\/meet\/\d+[^"'\s<]*/);
  if (!match) return null;
  return parseJoinTarget(match[0]);
}

export function eventInstant(
  value: { dateTime?: string; timeZone?: string } | undefined,
): number | null {
  if (!value?.dateTime) return null;
  const trimmed = value.dateTime.replace(/(\.\d{3})\d+/, "$1");
  if (/[zZ]$|[+-]\d{2}:?\d{2}$/.test(trimmed)) {
    const parsed = Date.parse(trimmed);
    return Number.isNaN(parsed) ? null : parsed;
  }
  const zone =
    value.timeZone === "UTC"
      ? "UTC"
      : ZONE_BY_WINDOWS[value.timeZone ?? ""] ?? "Europe/Zurich";
  const match = trimmed.match(
    /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})(?::(\d{2}))?/,
  );
  if (!match) return null;
  const [, year, month, day, hour, minute, second] = match;
  return zonedTimeToUtc(
    Number(year),
    Number(month),
    Number(day),
    Number(hour),
    Number(minute),
    Number(second ?? 0),
    zone,
  );
}

export function pickLiveMeeting(
  events: GraphEvent[],
  now: Date,
): LiveMeeting | null {
  const at = now.getTime();
  const live = events.flatMap((event) => {
    const target = joinTargetFromEvent(event);
    const startMs = eventInstant(event.start);
    const endMs = eventInstant(event.end);
    if (!target || startMs == null || endMs == null) return [];
    if (at < startMs || at > endMs) return [];
    return [
      {
        ...target,
        subject: event.subject?.trim() || "Teams-Meeting",
        startMs,
      },
    ];
  });
  live.sort((a, b) => b.startMs - a.startMs);
  return live[0] ?? null;
}

function zonedTimeToUtc(
  year: number,
  month: number,
  day: number,
  hour: number,
  minute: number,
  second: number,
  timeZone: string,
): number {
  const utc = Date.UTC(year, month - 1, day, hour, minute, second);
  const offset = zoneOffset(new Date(utc), timeZone);
  return utc - offset;
}

function zoneOffset(date: Date, timeZone: string): number {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone,
    hourCycle: "h23",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  }).formatToParts(date);
  const read = (type: string) =>
    Number(parts.find((part) => part.type === type)?.value);
  const asUtc = Date.UTC(
    read("year"),
    read("month") - 1,
    read("day"),
    read("hour"),
    read("minute"),
    read("second"),
  );
  return asUtc - date.getTime();
}
