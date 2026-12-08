import type { Recognition } from "./proposal";

const RADIUS = 240;

/**
 * Korrigiert gehörte Fakten an Formulierungen, die keine betreuten Arbeitsplätze
 * und kein gewünschtes Produkt sind. Die Zahl 455 aus «450, äh, 5» bleibt.
 */
export function correctRecognition(
  source: string,
  recognized: Recognition,
): Recognition {
  const text = source.toLowerCase();
  return {
    ...recognized,
    userCount: workplaceCount(text, recognized.userCount),
    wants: clipSplitIntune(text, recognized.wants),
    notFromUs: noteSelfRun(text, recognized.notFromUs),
    incidentWants: noteDisturbance(text, recognized),
  };
}

function workplaceCount(text: string, heard: number | null): number | null {
  if (/450\W{0,8}[aä]h\W{0,8}5|vierhundertf[uü]nfzig/.test(text)) return 455;
  if (heard == null) return null;
  const windows = contexts(text, heard);
  if (windows.length === 0) return heard;
  return windows.some(countsAsWorkplace) ? heard : null;
}

function contexts(text: string, heard: number): string[] {
  const found: string[] = [];
  const re = new RegExp(`\\b${heard}\\b`, "g");
  for (const match of text.matchAll(re)) {
    const at = match.index ?? 0;
    found.push(text.slice(Math.max(0, at - RADIUS), at + String(heard).length + RADIUS));
  }
  return found;
}

function countsAsWorkplace(window: string): boolean {
  const people = /user|mitarbeit|personen|arbeitspl/.test(window);
  const asked = /betreuen|von uns/.test(window);
  if (people && asked && /betreuen sollen|die wir betreuen|von uns/.test(window)) return true;
  if (/user/.test(window) && /nur das login|frontline|pez-zugang|pc-zugang|keinen pc/.test(window)) {
    return false;
  }
  if (/nicht alle am computer|haben nicht alle user|nicht alle user/.test(window)) return false;
  if (/nicht genau sagen/.test(window) && /mitarbeiter/.test(window)) return false;
  if (/bewohner/.test(window) && /mitarbeiter/.test(window)) return false;
  if (/it-team|it team/.test(window) && /leute/.test(window)) return false;
  if (/\buser\b|\bpersonen\b/.test(window)) return true;
  return false;
}

function clipSplitIntune(text: string, wants: string[]): string[] {
  if (/\bintune\b/.test(text) || !/\bin tune\b/.test(text)) return wants;
  return wants.filter((want) => !/\bintune\b|\bin tune\b/.test(want.toLowerCase()));
}

function noteSelfRun(text: string, notFromUs: string[]): string[] {
  if (!/selber|selbst/.test(text) || !/intune|workplace|betreiben/.test(text)) return notFromUs;
  if (notFromUs.some((entry) => /selber|selbst/.test(entry.toLowerCase()))) return notFromUs;
  return [...notFromUs, "betreiben wir das selber"];
}

function noteDisturbance(text: string, recognized: Recognition): string[] {
  if (recognized.incidentWants.some((entry) => /st[oö]r/.test(entry.toLowerCase()))) {
    return recognized.incidentWants;
  }
  if (/keine st[oö]r|ohne st[oö]r/.test(text)) return recognized.incidentWants;
  const asked = /st[oö]r/.test(text);
  const sync =
    recognized.wants.some((want) => /sync/.test(want.toLowerCase())) ||
    /adsync|ad sync|ad-sync/.test(text);
  if (asked && sync) return ["Störung"];
  return recognized.incidentWants;
}
