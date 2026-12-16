import type { CalculationDefaults } from "./profil";

const memory = new Map<string, Pick<CalculationDefaults, "defaultBookingType">>();

function storageKey(id: string): string {
  return `mcs-calc-defaults:${id}`;
}

/** Hält die Buchungsart, die mcs_kalkulation nicht als Spalte hat. */
export function rememberCalculationDefaults(
  id: string,
  defaults: Pick<CalculationDefaults, "defaultBookingType">,
): void {
  memory.set(id, defaults);
  try {
    sessionStorage.setItem(storageKey(id), JSON.stringify(defaults));
  } catch {
    // Node und private Mode haben keinen Speicher.
  }
}

export function readCalculationDefaults(
  id: string,
): Pick<CalculationDefaults, "defaultBookingType"> | null {
  const cached = memory.get(id);
  if (cached) return cached;
  try {
    const raw = sessionStorage.getItem(storageKey(id));
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Pick<CalculationDefaults, "defaultBookingType">;
    memory.set(id, parsed);
    return parsed;
  } catch {
    return null;
  }
}

export function resetCalculationDefaults(): void {
  memory.clear();
}
