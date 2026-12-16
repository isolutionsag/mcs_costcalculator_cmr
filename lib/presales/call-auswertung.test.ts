import { describe, expect, it } from "vitest";
import { leereAntworten } from "./beleg";
import {
  callFaellig,
  callSystemPrompt,
  uebernehmeCallVorschlag,
  vereineAuswertung,
  vorschlagAusAuswertung,
  werteModellAntwort,
  type CallModell,
  type CallVorschlag,
} from "./call-auswertung";
import type { PresalesFall } from "./fall";
import { standVon, statusAnzeigen } from "./schritt-stand";
import { PROZESS_SCHRITTE } from "./prozess-schritte";

const TRANSKRIPT = [
  "Das Budget liegt bei achtzigtausend Franken für dieses Jahr.",
  "Entschieden hat Anna Meier von der Geschäftsleitung.",
  "Das Kundenbedürfnis ist ein betreuter Workplace.",
].join(" ");

function modell(overrides: Partial<CallModell> = {}): CallModell {
  return {
    beantwortet: [
      {
        id: "budget",
        text: "achtzigtausend Franken",
        beleg: "Das Budget liegt bei achtzigtausend Franken für dieses Jahr.",
      },
      {
        id: "firma",
        text: "Erfunden AG",
        beleg: "dieser Satz steht nicht im Transkript",
      },
    ],
    offen: ["budget", "authority", "need"],
    bant: {
      budget: { status: "geklaert", wert: "achtzigtausend Franken" },
      authority: { status: "geklaert", wert: "Anna Meier" },
      need: { status: "geklaert", wert: "eine Million, steht so nicht da" },
      timing: { status: "offen", wert: null },
    },
    zusammenfassung: null,
    notizen: null,
    offeneFragenText: null,
    ...overrides,
  };
}

function fall(): PresalesFall {
  const antworten = leereAntworten().map((antwort) =>
    antwort.id === "need"
      ? { ...antwort, status: "beantwortet" as const, text: "Workplace betreuen", beleg: "schon gespeichert im Fall" }
      : antwort,
  );
  return {
    id: "presales-test",
    opportunityName: "Presales Test",
    customer: "Testfirma Presales",
    accountId: null,
    datum: "2026-12-16T08:00:00.000Z",
    status: "gespraech",
    geschlossen: false,
    zusammenfassung: null,
    antworten,
    transcript: "",
    calculationId: null,
    schritte: {},
  };
}

describe("Auswertung der Modellantwort", () => {
  it("behält belegte Antworten, verwirft erfundene und fragt Bekanntes nicht erneut", () => {
    const result = werteModellAntwort(modell(), {
      transcript: TRANSKRIPT,
      bekannt: fall().antworten,
    });

    expect(result.beantwortet.map((item) => item.id)).toEqual(["budget", "authority"]);
    expect(result.beantwortet.find((item) => item.id === "authority")?.text).toBe("Anna Meier");
    expect(result.offen.map((item) => item.id)).not.toContain("budget");
    expect(result.offen.map((item) => item.id)).not.toContain("need");
    expect(result.offen.map((item) => item.id)).not.toContain("authority");
    expect(result.offen.map((item) => item.id)).toContain("firma");
    expect(result.offen.map((item) => item.id)).toContain("timing");

    expect(result.bant.find((item) => item.key === "budget")).toMatchObject({
      status: "geklaert",
      wert: "achtzigtausend Franken",
    });
    expect(result.bant.find((item) => item.key === "authority")).toMatchObject({
      status: "geklaert",
      wert: "Anna Meier",
    });
    expect(result.bant.find((item) => item.key === "need")).toMatchObject({
      status: "geklaert",
      wert: "Workplace betreuen",
    });
    expect(result.bant.find((item) => item.key === "timing")?.status).toBe("offen");
  });

  it("behält eine frühere Antwort, wenn die nächste Antwort sie nicht wiederholt", () => {
    const erste = werteModellAntwort(modell(), {
      transcript: TRANSKRIPT,
      bekannt: leereAntworten(),
    });
    const zweite = werteModellAntwort(
      modell({
        beantwortet: [],
        bant: {
          budget: { status: "offen", wert: null },
          authority: { status: "offen", wert: null },
          need: { status: "offen", wert: null },
          timing: { status: "offen", wert: null },
        },
      }),
      { transcript: TRANSKRIPT, bekannt: leereAntworten() },
    );
    const vereint = vereineAuswertung(erste, zweite);
    expect(vereint.beantwortet.map((item) => item.id)).toContain("budget");
    expect(vereint.offen.map((item) => item.id)).not.toContain("budget");
    expect(vereint.bant.find((item) => item.key === "budget")?.status).toBe("geklaert");
  });

  it("lässt BANT offen, wenn der Wert nicht im Transkript steht", () => {
    const result = werteModellAntwort(
      modell({
        beantwortet: [],
        bant: {
          budget: { status: "geklaert", wert: "eine Million" },
          authority: { status: "offen", wert: null },
          need: { status: "offen", wert: null },
          timing: { status: "offen", wert: null },
        },
      }),
      { transcript: TRANSKRIPT, bekannt: leereAntworten() },
    );
    expect(result.beantwortet).toEqual([]);
    expect(result.bant.find((item) => item.key === "budget")?.status).toBe("offen");
    expect(result.offen.map((item) => item.id)).toContain("budget");
  });

  it("nennt im Prompt die Fragen und verbietet schon bekannte Fragen", () => {
    const prompt = callSystemPrompt(false);
    expect(prompt).toContain("budget (BANT)");
    expect(prompt).toContain("is_s10_01");
    expect(prompt).toContain("nicht in offen");
    expect(prompt).toContain("zusammenfassung, notizen und offeneFragenText auf null");
  });
});

describe("Call-Takt", () => {
  it("wertet eine neue Äusserung sofort aus und sonst erst nach 25 Sekunden", () => {
    expect(
      callFaellig({ jetzt: 1_000, letztePruefung: 0, geaendert: true, aeusserung: true }),
    ).toBe(true);
    expect(
      callFaellig({ jetzt: 20_000, letztePruefung: 0, geaendert: true, aeusserung: false }),
    ).toBe(false);
    expect(
      callFaellig({ jetzt: 25_000, letztePruefung: 0, geaendert: true, aeusserung: false }),
    ).toBe(true);
    expect(
      callFaellig({ jetzt: 40_000, letztePruefung: 0, geaendert: false, aeusserung: false }),
    ).toBe(false);
  });
});

describe("Vorschlag übernehmen", () => {
  const vorschlag: CallVorschlag = {
    felder: [
      { id: "budget", label: "Budget", gruppe: "BANT", wert: "achtzigtausend Franken" },
      { id: "is_s10_01", label: "Kundenbedürfnis", gruppe: "S10", wert: "betreuter Workplace" },
      { id: "notizen", label: "Notizen", gruppe: "Notizen", wert: "Anna ist IT-Leiterin" },
    ],
    zusammenfassung: "Der Kunde will einen betreuten Workplace.",
    offeneFragen: "Timing ist noch offen.",
  };

  it("füllt Schritt 1 und Schritt 2 und lässt eine bestehende Antwort stehen", () => {
    const next = uebernehmeCallVorschlag(fall(), vorschlag, TRANSKRIPT);
    const discovery = PROZESS_SCHRITTE.find((item) => item.id === "discovery");
    const zusammenfassung = PROZESS_SCHRITTE.find((item) => item.id === "zusammenfassung");
    expect(discovery && statusAnzeigen(next, discovery)).toBe("erledigt");
    expect(standVon(next, "discovery").felder.notizen).toBe("Anna ist IT-Leiterin");
    expect(next.antworten.find((item) => item.id === "budget")?.text).toBe(
      "achtzigtausend Franken",
    );
    expect(next.antworten.find((item) => item.id === "is_s10_01")?.text).toBe(
      "betreuter Workplace",
    );
    expect(next.antworten.find((item) => item.id === "need")?.text).toBe("Workplace betreuen");
    expect(zusammenfassung && statusAnzeigen(next, zusammenfassung)).toBe("erledigt");
    expect(standVon(next, "zusammenfassung").felder.zusammenfassung).toBe(
      "Der Kunde will einen betreuten Workplace.",
    );
    expect(standVon(next, "zusammenfassung").felder["offene-fragen"]).toBe(
      "Timing ist noch offen.",
    );
    expect(next.transcript).toContain("achtzigtausend Franken");
  });

  it("markiert Schritt 2 nicht als erledigt, wenn die Zusammenfassung leer bleibt", () => {
    const next = uebernehmeCallVorschlag(
      fall(),
      { ...vorschlag, zusammenfassung: "  " },
      TRANSKRIPT,
    );
    expect(standVon(next, "zusammenfassung").status).toBe("in-arbeit");
    expect(standVon(next, "discovery").status).toBe("erledigt");
  });

  it("übernimmt die erkannte Antwort in den bearbeitbaren Vorschlag", () => {
    const auswertung = werteModellAntwort(modell(), {
      transcript: TRANSKRIPT,
      bekannt: fall().antworten,
    });
    const gebaut = vorschlagAusAuswertung(auswertung, fall().antworten, {
      notizen: "",
      zusammenfassung: "",
      offeneFragen: "",
    });
    expect(gebaut.felder.find((feld) => feld.id === "budget")?.wert).toBe(
      "achtzigtausend Franken",
    );
    expect(gebaut.felder.find((feld) => feld.id === "authority")?.wert).toBe("Anna Meier");
    expect(gebaut.felder.find((feld) => feld.id === "need")?.wert).toBe("Workplace betreuen");
    expect(gebaut.offeneFragen).toContain("Timing");
  });
});
