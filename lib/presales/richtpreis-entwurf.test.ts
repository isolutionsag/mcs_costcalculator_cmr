import { describe, expect, it } from "vitest";
import { leereAntworten } from "./beleg";
import { formatChf } from "@/lib/format";
import type { PresalesFall } from "./fall";
import { PLATZHALTER_HINWEIS, PREISBASIS, type Leistungsart } from "./preisbasis";
import {
  entwurfAusModell,
  rechneRichtpreis,
  richtpreisText,
  uebernehmeRichtpreisEntwurf,
} from "./richtpreis-entwurf";
import { standVon, statusAnzeigen } from "./schritt-stand";
import { PROZESS_SCHRITTE } from "./prozess-schritte";

const mitWerten: Leistungsart[] = [
  {
    id: "workplace",
    name: "Workplace",
    tagessatz: { betrag: 1_000, hinweis: "" },
    richtwert: { betrag: 8_000, hinweis: "" },
  },
  {
    id: "infrastruktur",
    name: "Infrastruktur",
    tagessatz: { betrag: null, hinweis: PLATZHALTER_HINWEIS },
    richtwert: { betrag: null, hinweis: PLATZHALTER_HINWEIS },
  },
];

function fall(): PresalesFall {
  return {
    id: "presales-test",
    opportunityName: "Presales Test",
    customer: "Testfirma Presales",
    accountId: null,
    datum: "2026-12-16T08:00:00.000Z",
    status: "gespraech",
    geschlossen: false,
    zusammenfassung: null,
    antworten: leereAntworten(),
    transcript: "",
    calculationId: null,
    schritte: {},
  };
}

describe("Preisrechnung", () => {
  it("rechnet eine Spanne aus Tagen und Tagessatz", () => {
    const positionen = rechneRichtpreis(
      [
        {
          artId: "workplace",
          basis: "tagessatz",
          tageVon: 2,
          tageBis: 4,
          umfang: "Arbeitsplätze einrichten",
        },
      ],
      mitWerten,
    );
    expect(positionen[0]?.betragVon).toBe(2_000);
    expect(positionen[0]?.betragBis).toBe(4_000);
    expect(richtpreisText(positionen)).toBe(`${formatChf(2_000)}–${formatChf(4_000)}`);
  });

  it("gibt bei fehlendem Tagessatz keine Zahl aus", () => {
    const positionen = rechneRichtpreis(
      [{ artId: "infrastruktur", basis: "tagessatz", tageVon: 3, tageBis: 5 }],
      mitWerten,
    );
    expect(positionen[0]?.betragVon).toBeNull();
    expect(positionen[0]?.offen).toContain(PLATZHALTER_HINWEIS);
    expect(positionen[0]?.offen).toContain("Keine Zahl");
    expect(richtpreisText(positionen)).toBe("Keine Zahl.");
  });

  it("gibt bei fehlendem Aufwand keine Zahl aus", () => {
    const positionen = rechneRichtpreis(
      [{ artId: "workplace", basis: "tagessatz", tageVon: null, tageBis: null }],
      mitWerten,
    );
    expect(positionen[0]?.betragVon).toBeNull();
    expect(positionen[0]?.offen).toContain("Aufwand in Tagen fehlt");
    expect(richtpreisText(positionen)).toBe("Keine Zahl.");
  });

  it("nutzt einen vorhandenen Richtwert, ohne Tage zu erfinden", () => {
    const positionen = rechneRichtpreis(
      [{ artId: "workplace", basis: "richtwert", tageVon: null, tageBis: null }],
      mitWerten,
    );
    expect(positionen[0]?.betragVon).toBe(8_000);
    expect(positionen[0]?.tageVon).toBeNull();
    expect(richtpreisText(positionen)).toBe(formatChf(8_000));
  });
});

describe("Auswertung der Modellantwort", () => {
  it("lässt Platzhalter als offene Punkte stehen und übernimmt keine Modellpreise", () => {
    const entwurf = entwurfAusModell(
      {
        ausgangslage: "Der Kunde braucht 120 Arbeitsplätze. CHF 99999 wäre erfunden.",
        leistungen: [
          {
            artId: "workplace",
            basis: "tagessatz",
            tageVon: 3,
            tageBis: 5,
            umfang: "Betreuter Workplace, CHF 99999",
          },
          {
            artId: "gibt-es-nicht",
            basis: "tagessatz",
            tageVon: 1,
            tageBis: 1,
            umfang: "Erfunden",
          },
        ],
        annahmen: ["Microsoft-Plattform ist gesetzt."],
        offenePunkte: ["Kundentyp fehlt."],
      },
      PREISBASIS,
    );
    expect(entwurf.richtpreis).toBe("Keine Zahl.");
    expect(entwurf.richtpreis).not.toMatch(/\d/);
    expect(entwurf.offenePunkte).toContain(PLATZHALTER_HINWEIS);
    expect(entwurf.offenePunkte).toContain("Unbekannte Leistungsart");
    expect(entwurf.offenePunkte).toContain("Kundentyp fehlt.");
    expect(entwurf.leistungsumfang).not.toContain("99999");
    expect(entwurf.ausgangslage).toContain("120 Arbeitsplätze");
  });
});

describe("Entwurf übernehmen", () => {
  it("speichert den bearbeiteten Entwurf und setzt Schritt 8 auf erledigt", () => {
    const next = uebernehmeRichtpreisEntwurf(fall(), {
      ausgangslage: "Im Test ergänzt.",
      leistungsumfang: "Workplace",
      richtpreis: "Keine Zahl.",
      annahmen: "Aufwand noch offen.",
      "offene-punkte": PLATZHALTER_HINWEIS,
      dokument: "Ausgangslage\nIm Test ergänzt.",
    });
    const schritt = PROZESS_SCHRITTE.find((item) => item.id === "richtpreis");
    expect(schritt && statusAnzeigen(next, schritt)).toBe("erledigt");
    expect(standVon(next, "richtpreis").felder.ausgangslage).toBe("Im Test ergänzt.");
    expect(standVon(next, "richtpreis").felder.richtpreis).toBe("Keine Zahl.");
    expect(standVon(next, "richtpreis").felder["offene-punkte"]).toBe(PLATZHALTER_HINWEIS);
  });
});
