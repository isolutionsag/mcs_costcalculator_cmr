import ExcelJS from "exceljs";
import { describe, expect, it } from "vitest";
import { leereAntworten } from "./beleg";
import type { PresalesFall } from "./fall";
import type { QuestionnaireFrage } from "./questionnaire-fragen";
import {
  HERKUNFT_CALL,
  felderAusQuestionnaire,
  questionnaireXlsxBlob,
  uebernehmeQuestionnaire,
  werteQuestionnaireModell,
} from "./questionnaire-vorbereitung";
import { standVon } from "./schritt-stand";

const katalog: QuestionnaireFrage[] = [
  { id: "org-01", bereich: "Organisation", text: "Wie heisst das Unternehmen?" },
  { id: "wp-01", bereich: "Workplace", text: "Wie viele Arbeitsplätze sollen betreut werden?" },
  { id: "umfeld-02", bereich: "Umfeld", text: "Ist der Kunde kommerziell oder eine NPO?" },
  { id: "umfeld-01", bereich: "Umfeld", text: "Welche Dienste oder Lizenzen sind gewünscht?" },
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

describe("Questionnaire aus der Modellantwort", () => {
  it("setzt vorausgefüllt, offen und nicht relevant", () => {
    const zeilen = werteQuestionnaireModell(
      {
        fragen: [
          {
            id: "org-01",
            zustand: "vorausgefuellt",
            antwort: "  Testfirma Presales ",
            formulierung: "Andere Frage",
          },
          {
            id: "wp-01",
            zustand: "offen",
            antwort: "sollte leer bleiben",
            formulierung: " Wie viele Arbeitsplätze der Testfirma sollen betreut werden? ",
          },
          {
            id: "umfeld-02",
            zustand: "nicht relevant",
            antwort: "erfunden",
            formulierung: "Andere Frage",
          },
          {
            id: "unbekannt",
            zustand: "vorausgefuellt",
            antwort: "fällt weg",
            formulierung: "fällt weg",
          },
        ],
      },
      katalog,
    );

    const firma = zeilen.find((zeile) => zeile.id === "org-01");
    expect(firma?.zustand).toBe("vorausgefuellt");
    expect(firma?.antwort).toBe("Testfirma Presales");
    expect(firma?.herkunft).toBe(HERKUNFT_CALL);
    expect(firma?.formulierung).toBe("Wie heisst das Unternehmen?");

    const workplace = zeilen.find((zeile) => zeile.id === "wp-01");
    expect(workplace?.zustand).toBe("offen");
    expect(workplace?.antwort).toBe("");
    expect(workplace?.formulierung).toBe(
      "Wie viele Arbeitsplätze der Testfirma sollen betreut werden?",
    );
    expect(workplace?.herkunft).toBe("");

    const npo = zeilen.find((zeile) => zeile.id === "umfeld-02");
    expect(npo?.zustand).toBe("nicht-relevant");
    expect(npo?.antwort).toBe("");
    expect(npo?.herkunft).toBe("");

    const dienste = zeilen.find((zeile) => zeile.id === "umfeld-01");
    expect(dienste?.zustand).toBe("offen");
    expect(dienste?.formulierung).toBe("Welche Dienste oder Lizenzen sind gewünscht?");
    expect(zeilen.some((zeile) => zeile.id === "unbekannt")).toBe(false);
  });

  it("lässt eine vorausgefüllte Antwort ohne Beleg in den Angaben offen", () => {
    const zeilen = werteQuestionnaireModell(
      {
        fragen: [
          {
            id: "org-01",
            zustand: "vorausgefuellt",
            antwort: "Erfundenes Rechenzentrum",
            formulierung: "Wie heisst das Unternehmen?",
          },
        ],
      },
      katalog,
      "Kunde: Testfirma Presales. Budget 80'000 Franken.",
    );
    expect(zeilen.find((zeile) => zeile.id === "org-01")?.zustand).toBe("offen");
    expect(zeilen.find((zeile) => zeile.id === "org-01")?.antwort).toBe("");
  });

  it("übernimmt die bearbeitete Vorschau in Schritt 10", () => {
    const zeilen = werteQuestionnaireModell(
      {
        fragen: [
          {
            id: "org-01",
            zustand: "vorausgefuellt",
            antwort: "Testfirma Presales",
            formulierung: "Wie heisst das Unternehmen?",
          },
        ],
      },
      katalog,
    );
    const bearbeitet = zeilen.map((zeile) =>
      zeile.id === "wp-01" ? { ...zeile, formulierung: "Im Test geschärft." } : zeile,
    );
    const next = uebernehmeQuestionnaire(fall(), felderAusQuestionnaire(bearbeitet));
    const stand = standVon(next, "questionnaire");
    expect(stand.status).toBe("erledigt");
    expect(stand.felder.uebersicht).toContain(HERKUNFT_CALL);
    expect(stand.felder.uebersicht).toContain("Im Test geschärft.");
    expect(stand.felder.vorschau).toContain("Testfirma Presales");
  });

  it("exportiert die Vorschau als Excel mit Bereich, Zustand und Herkunft", async () => {
    const zeilen = werteQuestionnaireModell(
      {
        fragen: [
          {
            id: "org-01",
            zustand: "vorausgefüllt",
            antwort: "Testfirma Presales",
            formulierung: "Wie heisst das Unternehmen?",
          },
        ],
      },
      katalog,
    );
    const blob = await questionnaireXlsxBlob(zeilen);
    const workbook = new ExcelJS.Workbook();
    await workbook.xlsx.load(await blob.arrayBuffer());
    const sheet = workbook.getWorksheet("Questionnaire");
    expect(sheet?.getCell(1, 1).value).toBe("Questionnaire");
    expect(sheet?.getCell(3, 1).value).toBe("Bereich");
    expect(sheet?.getCell(3, 4).value).toBe("Zustand");
    expect(sheet?.getCell(4, 1).value).toBe("Organisation");
    expect(sheet?.getCell(4, 4).value).toBe("Vorausgefüllt");
    expect(sheet?.getCell(4, 5).value).toBe("Testfirma Presales");
    expect(sheet?.getCell(4, 6).value).toBe(HERKUNFT_CALL);
  });
});
