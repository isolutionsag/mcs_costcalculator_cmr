import type { PresalesFall } from "./fall";
import { frageById } from "./fragen";
import { PROZESS_SCHRITTE, type ProzessSchritt } from "./prozess-schritte";

export type SchrittStatus = "offen" | "in-arbeit" | "erledigt" | "uebersprungen";

export interface SchrittStand {
  status: SchrittStatus;
  felder: Record<string, string>;
  entscheidung: "ja" | "nein" | null;
  uebersprungenDurch: string | null;
}

export interface ErfassterPunkt {
  schritt: string;
  label: string;
  wert: string;
}

const STATUS_LABEL: Record<SchrittStatus, string> = {
  offen: "Offen",
  "in-arbeit": "In Arbeit",
  erledigt: "Erledigt",
  uebersprungen: "Übersprungen",
};

export function statusLabel(status: SchrittStatus): string {
  return STATUS_LABEL[status];
}

export function leererStand(): SchrittStand {
  return {
    status: "offen",
    felder: {},
    entscheidung: null,
    uebersprungenDurch: null,
  };
}

export function standVon(fall: PresalesFall, schrittId: string): SchrittStand {
  return fall.schritte?.[schrittId] ?? leererStand();
}

function hatFelder(stand: SchrittStand): boolean {
  return Object.values(stand.felder).some((wert) => wert.trim().length > 0);
}

function hatDiscoveryAntworten(fall: PresalesFall): boolean {
  return fall.antworten.some(
    (antwort) => antwort.status === "beantwortet" && Boolean(antwort.text?.trim()),
  );
}

function hatInhalt(fall: PresalesFall, schritt: ProzessSchritt, stand: SchrittStand): boolean {
  if (hatFelder(stand) || stand.entscheidung) return true;
  return schritt.id === "discovery" && hatDiscoveryAntworten(fall);
}

/** Anzeige, auch wenn der gespeicherte Status noch «offen» ist, aber schon Inhalt da ist. */
export function statusAnzeigen(fall: PresalesFall, schritt: ProzessSchritt): SchrittStatus {
  const stand = standVon(fall, schritt.id);
  if (stand.status === "uebersprungen" || stand.status === "erledigt") return stand.status;
  if (stand.status === "in-arbeit" || hatInhalt(fall, schritt, stand)) return "in-arbeit";
  return "offen";
}

function mitStand(fall: PresalesFall, schrittId: string, stand: SchrittStand): PresalesFall {
  return {
    ...fall,
    schritte: { ...(fall.schritte ?? {}), [schrittId]: stand },
  };
}

export function speichereFelder(
  fall: PresalesFall,
  schrittId: string,
  felder: Record<string, string>,
  abschliessen: boolean,
): PresalesFall {
  const bisher = standVon(fall, schrittId);
  return mitStand(fall, schrittId, {
    ...bisher,
    felder,
    status: abschliessen ? "erledigt" : "in-arbeit",
    uebersprungenDurch: null,
  });
}

export function ueberspringeOptional(fall: PresalesFall, schrittId: string): PresalesFall {
  const schritt = PROZESS_SCHRITTE.find((item) => item.id === schrittId);
  if (!schritt || schritt.art !== "optional") return fall;
  const bisher = standVon(fall, schrittId);
  return mitStand(fall, schrittId, {
    ...bisher,
    status: "uebersprungen",
    uebersprungenDurch: null,
  });
}

export function oeffneWieder(fall: PresalesFall, schrittId: string): PresalesFall {
  const bisher = standVon(fall, schrittId);
  if (bisher.uebersprungenDurch) return fall;
  const schritt = PROZESS_SCHRITTE.find((item) => item.id === schrittId);
  return mitStand(fall, schrittId, {
    ...bisher,
    status: schritt && hatInhalt(fall, schritt, bisher) ? "in-arbeit" : "offen",
    uebersprungenDurch: null,
  });
}

function setzeUebersprungen(
  fall: PresalesFall,
  ids: string[],
  durch: string,
): PresalesFall {
  let next = fall;
  for (const id of ids) {
    const bisher = standVon(next, id);
    next = mitStand(next, id, {
      ...bisher,
      status: "uebersprungen",
      uebersprungenDurch: durch,
    });
  }
  return next;
}

function hebeUebersprungen(fall: PresalesFall, durch: string): PresalesFall {
  let next = fall;
  for (const schritt of PROZESS_SCHRITTE) {
    const stand = standVon(next, schritt.id);
    if (stand.uebersprungenDurch !== durch) continue;
    next = mitStand(next, schritt.id, {
      ...stand,
      status: hatInhalt(next, schritt, stand) ? "in-arbeit" : "offen",
      uebersprungenDurch: null,
    });
  }
  return next;
}

export function setzeEntscheidung(
  fall: PresalesFall,
  schrittId: string,
  wert: "ja" | "nein",
  felder: Record<string, string> = {},
): PresalesFall {
  const schritt = PROZESS_SCHRITTE.find((item) => item.id === schrittId);
  if (!schritt || schritt.art !== "entscheidung") return fall;
  let next = hebeUebersprungen(fall, schrittId);
  const bisher = standVon(next, schrittId);
  next = mitStand(next, schrittId, {
    ...bisher,
    felder,
    entscheidung: wert,
    status: "erledigt",
    uebersprungenDurch: null,
  });
  if (wert === "ja") {
    if (schritt.schliesstBeiNein) next = { ...next, status: "gespraech", geschlossen: false };
    return next;
  }
  if (schritt.schliesstBeiNein) {
    const spaeter = PROZESS_SCHRITTE.filter((item) => item.nummer > schritt.nummer).map(
      (item) => item.id,
    );
    next = setzeUebersprungen(next, spaeter, schrittId);
    return { ...next, status: "abgeschlossen", geschlossen: true };
  }
  return setzeUebersprungen(next, schritt.ueberspringt ?? [], schrittId);
}

export function bereitsErfasst(fall: PresalesFall, bisNummer: number): ErfassterPunkt[] {
  const punkte: ErfassterPunkt[] = [];
  for (const schritt of PROZESS_SCHRITTE) {
    if (schritt.nummer >= bisNummer) break;
    if (schritt.id === "discovery") {
      for (const antwort of fall.antworten) {
        if (antwort.status !== "beantwortet" || !antwort.text?.trim()) continue;
        punkte.push({
          schritt: schritt.name,
          label: frageById(antwort.id)?.text ?? antwort.id,
          wert: antwort.text.trim(),
        });
      }
    }
    const stand = standVon(fall, schritt.id);
    if (stand.entscheidung) {
      punkte.push({
        schritt: schritt.name,
        label: "Entscheidung",
        wert: stand.entscheidung === "ja" ? "Ja" : "Nein",
      });
    }
    for (const feld of schritt.felder) {
      if (feld.frageId) continue;
      const wert = stand.felder[feld.id]?.trim();
      if (!wert) continue;
      punkte.push({ schritt: schritt.name, label: feld.label, wert });
    }
  }
  return punkte;
}

/** Text, den der AI-Chat als bekannten Stand der Opportunity erhält. */
export function kontextFuerAgent(fall: PresalesFall): string {
  const zeilen = [
    `Opportunity: ${fall.opportunityName}`,
    `Kunde: ${fall.customer}`,
    fall.geschlossen ? "Status: geschlossen" : "Status: offen",
  ];
  for (const schritt of PROZESS_SCHRITTE) {
    zeilen.push(
      `${schritt.nummer}. ${schritt.name}: ${statusLabel(statusAnzeigen(fall, schritt))}`,
    );
  }
  const bekannt = bereitsErfasst(fall, PROZESS_SCHRITTE.length + 1);
  if (bekannt.length === 0) {
    zeilen.push("Erfasste Angaben: keine");
  } else {
    zeilen.push("Erfasste Angaben:");
    for (const punkt of bekannt) {
      zeilen.push(`- ${punkt.schritt} / ${punkt.label}: ${punkt.wert}`);
    }
  }
  return zeilen.join("\n");
}
