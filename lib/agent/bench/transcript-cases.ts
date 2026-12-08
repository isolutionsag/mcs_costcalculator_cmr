import type { Recognition } from "../proposal";
import type { BenchCase } from "./cases";
import type { BenchExpect, RecognitionExpect } from "./score";
import { LOOSLI_TRANSCRIPT } from "./sources/loosli";
import { PETTER_TRANSCRIPT } from "./sources/petter";

const TENANT = "monitoring-hybrid-identity-pro-tenant";
const SPEAKER =
  /(?:^|\n)(?:Loosli Fabian|Thomas Bohli|Petter Kostenoptimierung|Speaker \d+ \(Meetingroom Schilthorn \{BE\|4\}\)|\(Meetingroom Schilthorn \{BE\|4\}\))[ \t]+\d+:\d+/g;

export const TRANSCRIPT_CASE_COUNT = 150;

type Source = {
  id: "petter" | "loosli";
  text: string;
};

function turnStarts(text: string): number[] {
  const starts = [0];
  for (const match of text.matchAll(SPEAKER)) {
    const at = match.index ?? 0;
    if (at > 0) starts.push(at);
  }
  return starts;
}

function windowsOf(source: Source, size: number, minLength: number): string[] {
  const starts = turnStarts(source.text);
  const out: string[] = [];
  for (let index = 0; index + size <= starts.length; index += 1) {
    const from = starts[index];
    const to =
      index + size < starts.length ? starts[index + size] : source.text.length;
    const text = source.text.slice(from, to).trim();
    if (text.length >= minLength) out.push(text);
  }
  return out;
}

function takeEvenly(items: string[], count: number): string[] {
  if (items.length < count) {
    throw new Error(`Nur ${items.length} Fenster, gebraucht werden ${count}.`);
  }
  const used = new Set<number>();
  const picked: string[] = [];
  for (let index = 0; index < count; index += 1) {
    let at = Math.round((index * (items.length - 1)) / (count - 1));
    while (used.has(at)) at += 1;
    used.add(at);
    picked.push(items[at]);
  }
  return picked;
}

function has455(text: string): boolean {
  return /450\s*,\s*äh,\s*5|vierhundertf[iì]nfzig/i.test(text);
}

function facts(patch: Partial<Recognition> & Pick<Recognition, "wants">): Recognition {
  return {
    customer: null,
    contactPerson: null,
    projectName: null,
    userCount: null,
    licenseMode: null,
    notFromUs: [],
    incidentWants: [],
    incidentDeclined: [],
    unclear: [],
    ...patch,
  };
}

function buildCase(text: string, index: number): BenchCase {
  const source: "petter" | "loosli" = /Schilthorn|Petter Kostenoptimierung/.test(text)
    ? "petter"
    : "loosli";
  const lower = text.toLowerCase();
  const users = has455(text) ? 455 : null;
  const nonprofit = /nonprofit/i.test(text);
  const adSync =
    /adsync|ad sync|active directory/i.test(text) &&
    /st[oö]r|kritisch|abdecken|connector|synchron/i.test(text);
  const selfRun = /selber/i.test(text) && /workplace|intune|in tune|betreiben/i.test(text);
  const foreignBackup = /swisscom/i.test(text) && /backup/i.test(text);
  const incident = /st[oö]rungsinformation|information bekommen, wenn a st[oö]rung/i.test(
    text,
  );
  const licenseStays = /ändern wir auch nichts|lizenzpartner/i.test(text);

  const expect: BenchExpect = {
    userCount: users,
    licenseMode: nonprofit ? "npo" : null,
    set: adSync ? [{ id: TENANT, quantity: 1 }] : [],
    absent: [],
    missingIncludes: [],
  };
  const wantsAny = adSync ? ["Sync"] : [];
  const notFromUsAny = [
    selfRun ? "selber" : null,
    foreignBackup ? "Backup" : null,
    licenseStays ? "Lizenz" : null,
  ].filter((item): item is string => Boolean(item));
  const recognition: RecognitionExpect = {
    userCount: users,
    licenseMode: nonprofit ? "npo" : null,
    wantsAny,
    notFromUsAny,
    incidentWantsAny: incident || adSync ? ["Störung"] : [],
    incidentDeclinedAny: [],
  };
  const gold = facts({
    userCount: users,
    licenseMode: nonprofit ? "npo" : null,
    wants: adSync ? ["AD Sync"] : [],
    notFromUs: [
      selfRun ? "betreiben wir das selber" : null,
      foreignBackup ? "Backup macht Swisscom" : null,
      licenseStays ? "Lizenzen bleiben beim Lizenzpartner" : null,
    ].filter((item): item is string => Boolean(item)),
    incidentWants: incident || adSync ? ["Störung"] : [],
    unclear: users == null && /\b(?:120|750|220|30000|13)\b/.test(lower) ? ["Userzahl"] : [],
  });

  const tags = [
    source,
    "asr",
    "userzahl",
    adSync ? "adsync" : "kein-katalog",
    nonprofit ? "npo" : null,
    selfRun ? "selbst" : null,
    foreignBackup ? "backup" : null,
    incident ? "stoerung" : null,
  ].filter((tag): tag is string => Boolean(tag));

  const body = text.replace(/^[^\n]+\d+:\d+[ \t]*/gm, " ").replace(/\s+/g, " ").trim();
  return {
    id: `tr-${String(index + 1).padStart(3, "0")}`,
    title: body.slice(0, 48),
    tags,
    input: { transcript: text },
    expect,
    recognition,
    gold,
  };
}

function collect(minLength: number): string[] {
  const sources: Source[] = [
    { id: "petter", text: PETTER_TRANSCRIPT },
    { id: "loosli", text: LOOSLI_TRANSCRIPT },
  ];
  const seen = new Set<string>();
  const all: string[] = [];
  for (const source of sources) {
    for (const size of [4, 3, 5]) {
      for (const text of windowsOf(source, size, minLength)) {
        if (seen.has(text)) continue;
        seen.add(text);
        all.push(text);
      }
    }
  }
  return all;
}

/** 150 wortgetreue Fenster. Dieselbe Fallstruktur wie die Kernfälle, der Text bleibt der Mitschnitt. */
export function buildTranscriptCases(count = TRANSCRIPT_CASE_COUNT): BenchCase[] {
  const all = collect(420);
  const picked = takeEvenly(all, count);
  return picked.map(buildCase);
}

export const transcriptCases: BenchCase[] = buildTranscriptCases();
