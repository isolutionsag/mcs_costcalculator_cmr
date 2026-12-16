import { leereAntworten, type FrageAntwort } from "./beleg";
import type { SchrittStand } from "./schritt-stand";

export type PresalesStatus = "gespraech" | "abgeschlossen";

export interface PresalesFall {
  id: string;
  opportunityName: string;
  customer: string;
  accountId: string | null;
  datum: string;
  status: PresalesStatus;
  /** True, wenn «Weiter mit Kunde?» mit Nein beantwortet wurde. */
  geschlossen?: boolean;
  zusammenfassung: string | null;
  antworten: FrageAntwort[];
  transcript: string;
  calculationId: string | null;
  /** Stand je Prozess-Schritt. Fehlt bei älteren lokalen Fällen. */
  schritte?: Record<string, SchrittStand>;
}

const STORAGE_KEY = "mcs-presales-faelle-v1";

function canStore(): boolean {
  return typeof localStorage !== "undefined";
}

export function loadFaelle(): PresalesFall[] {
  if (!canStore()) return [];
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as PresalesFall[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveFall(fall: PresalesFall): void {
  if (!canStore()) return;
  const all = loadFaelle().filter((item) => item.id !== fall.id);
  all.unshift(fall);
  localStorage.setItem(STORAGE_KEY, JSON.stringify(all));
}

export function getFall(id: string): PresalesFall | null {
  return loadFaelle().find((item) => item.id === id) ?? null;
}

export function neuerFall(input: {
  id: string;
  opportunityName: string;
  customer: string;
  accountId: string | null;
}): PresalesFall {
  return {
    ...input,
    datum: new Date().toISOString(),
    status: "gespraech",
    geschlossen: false,
    zusammenfassung: null,
    schritte: {},
    antworten: leereAntworten(),
    transcript: "",
    calculationId: null,
  };
}
