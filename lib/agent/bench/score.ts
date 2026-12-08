import type { AgentProposal, Recognition } from "../proposal";

export type LineExpect = {
  id: string;
  quantity?: number | null;
  incidentManagement?: boolean | null;
  selectedOptionId?: string | null;
};

export type BenchExpect = {
  customer?: string | null;
  contactPerson?: string | null;
  userCount?: number | null;
  licenseMode?: "profit" | "npo" | null;
  set: LineExpect[];
  /** Diese IDs dürfen nicht angewählt sein. */
  absent: string[];
  /** Jede Zeichenkette muss im offenen Text vorkommen. */
  missingIncludes: string[];
};

export type RecognitionExpect = {
  customer?: string | null;
  contactPerson?: string | null;
  userCount?: number | null;
  licenseMode?: "profit" | "npo" | null;
  wantsAny: string[];
  notFromUsAny: string[];
  incidentWantsAny: string[];
  incidentDeclinedAny: string[];
};

export type LayerScore = {
  pass: boolean;
  misses: string[];
};

function sameName(actual: string | null, expected: string | null): boolean {
  return (actual ?? "").trim().toLowerCase() === expected.trim().toLowerCase();
}

function listHas(entries: string[], needle: string): boolean {
  const wanted = needle.toLowerCase();
  return entries.some((entry) => entry.toLowerCase().includes(wanted));
}

export function scoreRecognition(
  actual: Recognition,
  expected: RecognitionExpect,
): LayerScore {
  const misses: string[] = [];
  if (expected.customer !== undefined && !sameName(actual.customer, expected.customer)) {
    misses.push(`Kunde ist «${actual.customer ?? "leer"}», erwartet «${expected.customer ?? "leer"}».`);
  }
  if (
    expected.contactPerson !== undefined &&
    !sameName(actual.contactPerson, expected.contactPerson)
  ) {
    misses.push(
      `Kontakt ist «${actual.contactPerson ?? "leer"}», erwartet «${expected.contactPerson ?? "leer"}».`,
    );
  }
  if (expected.userCount !== undefined && actual.userCount !== expected.userCount) {
    misses.push(`Userzahl ${actual.userCount ?? "leer"} statt ${expected.userCount ?? "leer"}.`);
  }
  if (expected.licenseMode !== undefined && actual.licenseMode !== expected.licenseMode) {
    misses.push(
      `Lizenzmodus ${actual.licenseMode ?? "leer"} statt ${expected.licenseMode ?? "leer"}.`,
    );
  }
  for (const needle of expected.wantsAny) {
    if (!listHas(actual.wants, needle)) misses.push(`Wunsch «${needle}» nicht erkannt.`);
  }
  for (const needle of expected.notFromUsAny) {
    if (!listHas(actual.notFromUs, needle)) {
      misses.push(`«${needle}» fehlt bei dem, was nicht von uns kommt.`);
    }
  }
  for (const needle of expected.incidentWantsAny) {
    if (!listHas(actual.incidentWants, needle)) {
      misses.push(`Incident-Wunsch «${needle}» nicht erkannt.`);
    }
  }
  for (const needle of expected.incidentDeclinedAny) {
    if (!listHas(actual.incidentDeclined, needle)) {
      misses.push(`Incident-Absage «${needle}» nicht erkannt.`);
    }
  }
  return { pass: misses.length === 0, misses };
}

export function scoreProposal(
  actual: AgentProposal,
  expected: BenchExpect,
): LayerScore {
  const misses: string[] = [];
  if (expected.customer !== undefined && !sameName(actual.customer, expected.customer)) {
    misses.push(`Kunde ist «${actual.customer ?? "leer"}», erwartet «${expected.customer ?? "leer"}».`);
  }
  if (
    expected.contactPerson !== undefined &&
    !sameName(actual.contactPerson, expected.contactPerson)
  ) {
    misses.push(
      `Kontakt ist «${actual.contactPerson ?? "leer"}», erwartet «${expected.contactPerson ?? "leer"}».`,
    );
  }
  if (expected.userCount !== undefined && actual.userCount !== expected.userCount) {
    misses.push(`Userzahl ${actual.userCount ?? "leer"} statt ${expected.userCount ?? "leer"}.`);
  }
  if (expected.licenseMode !== undefined && actual.licenseMode !== expected.licenseMode) {
    misses.push(
      `Lizenzmodus ${actual.licenseMode ?? "leer"} statt ${expected.licenseMode ?? "leer"}.`,
    );
  }

  const included = new Set(
    actual.changes.filter((change) => change.included).map((change) => change.id),
  );
  for (const line of expected.set) {
    const change = actual.changes.find((item) => item.id === line.id && item.included);
    if (!change) {
      misses.push(`${line.id} nicht gesetzt.`);
      continue;
    }
    if (line.quantity !== undefined && change.quantity !== line.quantity) {
      misses.push(`${line.id}: Menge ${change.quantity ?? "leer"} statt ${line.quantity ?? "leer"}.`);
    }
    if (
      line.incidentManagement !== undefined &&
      change.incidentManagement !== line.incidentManagement
    ) {
      misses.push(
        `${line.id}: Incident ${String(change.incidentManagement)} statt ${String(line.incidentManagement)}.`,
      );
    }
    if (
      line.selectedOptionId !== undefined &&
      change.selectedOptionId !== line.selectedOptionId
    ) {
      misses.push(
        `${line.id}: Ausprägung ${change.selectedOptionId ?? "leer"} statt ${line.selectedOptionId ?? "leer"}.`,
      );
    }
  }
  for (const id of expected.absent) {
    if (included.has(id)) misses.push(`${id} gesetzt, obwohl es wegbleiben soll.`);
  }
  const allowed = new Set(expected.set.map((line) => line.id));
  for (const id of included) {
    if (!allowed.has(id)) misses.push(`${id} zusätzlich gesetzt.`);
  }
  const missingText = actual.missing.join("\n").toLowerCase();
  for (const needle of expected.missingIncludes) {
    if (!missingText.includes(needle.toLowerCase())) {
      misses.push(`Offener Punkt «${needle}» fehlt.`);
    }
  }
  return { pass: misses.length === 0, misses };
}
