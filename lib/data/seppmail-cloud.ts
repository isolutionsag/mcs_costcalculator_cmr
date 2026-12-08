import source from "./seppmail-cloud-partnerpreise.json";
import type { SeppmailCloudLineState } from "./types";

export type SeppmailCloudModeId = string;

export interface SeppmailCloudMode {
  id: string;
  name: string;
  beschreibung: string;
}

export interface SeppmailCloudOption {
  id: string;
  name: string;
  unitLabel: string;
  /** Partnerpreis CHF / User / Monat (vor Marge); null = offen. */
  price: number | null;
  preisOffen: boolean;
  defaultIncluded: boolean;
  /** Wenn gesetzt: Option nur in diesen Modi sichtbar. */
  modes?: string[];
}

/** Add-on-Container für den SEPPmail.cloud-Lizenz-Konfigurator. */
export const SEPPMAIL_LIZENZ_ADDON_ID = "seppmail-lizenz-pro-user";

export const seppmailCloudModes: SeppmailCloudMode[] = source.modes.map(
  (mode) => ({
    id: mode.id,
    name: mode.name,
    beschreibung: mode.beschreibung,
  }),
);

export const seppmailCloudOptions: SeppmailCloudOption[] = source.options.map(
  (option) => ({
    id: option.id,
    name: option.name,
    unitLabel: option.unitLabel,
    price: option.price,
    preisOffen: Boolean(option.preisOffen) || option.price == null,
    defaultIncluded: Boolean(option.defaultIncluded),
    modes: option.modes,
  }),
);

export function defaultSeppmailCloudState(
  modeId = seppmailCloudModes[0]?.id ?? "inline",
): SeppmailCloudLineState {
  const options: SeppmailCloudLineState["options"] = {};
  for (const option of seppmailCloudOptions) {
    options[option.id] = {
      included: option.defaultIncluded,
      quantity: 1,
    };
  }
  return { modeId, options };
}

export function ensureSeppmailCloudState(
  state?: SeppmailCloudLineState | null,
): SeppmailCloudLineState {
  if (!state) return defaultSeppmailCloudState();
  const options = { ...defaultSeppmailCloudState(state.modeId).options };
  for (const [id, value] of Object.entries(state.options ?? {})) {
    options[id] = {
      included: Boolean(value.included),
      quantity: Math.max(0, value.quantity ?? 1),
    };
  }
  const modeId = seppmailCloudModes.some((m) => m.id === state.modeId)
    ? state.modeId
    : (seppmailCloudModes[0]?.id ?? "inline");
  return { modeId, options };
}

export function optionsForMode(modeId: string): SeppmailCloudOption[] {
  return seppmailCloudOptions.filter(
    (option) => !option.modes || option.modes.includes(modeId),
  );
}

/** Summe der Optionen mit bekanntem Partnerpreis (offen → 0). */
export function seppmailCloudOptionsTotal(
  state?: SeppmailCloudLineState | null,
): number {
  const current = ensureSeppmailCloudState(state);
  let sum = 0;
  for (const option of optionsForMode(current.modeId)) {
    const row = current.options[option.id];
    if (!row?.included || option.preisOffen || option.price == null) continue;
    sum += option.price * Math.max(0, row.quantity);
  }
  return Math.round((sum + Number.EPSILON) * 100) / 100;
}

/** Ausgewählte Optionen ohne Listenpreis. */
export function seppmailCloudOpenOptions(
  state?: SeppmailCloudLineState | null,
): SeppmailCloudOption[] {
  const current = ensureSeppmailCloudState(state);
  return optionsForMode(current.modeId).filter((option) => {
    const row = current.options[option.id];
    return Boolean(row?.included) && (option.preisOffen || option.price == null);
  });
}
