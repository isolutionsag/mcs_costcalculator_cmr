import { describe, expect, it } from "vitest";
import {
  belegImTranskript,
  leereAntworten,
  naechsteFragen,
  setzeStatus,
  uebernehmeVorschlaege,
} from "./beleg";
import { kundentypAusBeleg, faktenAusAntworten } from "./fakten";
import { offeneQuestionnairePunkte, questionnaireAlsText } from "./questionnaire";

const TRANSKRIPT =
  "Wir sind die Testfirma Presales und betreuen etwa 120 User. Wir sind eine NPO.";

describe("belegImTranskript", () => {
  it("nimmt ein wörtliches Zitat an", () => {
    expect(belegImTranskript(TRANSKRIPT, "betreuen etwa 120 User")).toBe(true);
  });

  it("lehnt einen Beleg ab, der nicht im Transkript steht", () => {
    expect(belegImTranskript(TRANSKRIPT, "Wir haben ein Budget von 80000")).toBe(
      false,
    );
  });

  it("lehnt zu kurze Belege ab", () => {
    expect(belegImTranskript(TRANSKRIPT, "120 User")).toBe(false);
  });
});

describe("uebernehmeVorschlaege", () => {
  it("markiert nur offene Fragen mit Beleg", () => {
    const start = setzeStatus(leereAntworten(), "budget", "uebersprungen");
    const result = uebernehmeVorschlaege(
      start,
      [
        {
          id: "anzahl-user",
          text: "120 User",
          beleg: "betreuen etwa 120 User",
        },
        {
          id: "budget",
          text: "keins",
          beleg: "betreuen etwa 120 User",
        },
        {
          id: "firma",
          text: "Erfunden AG",
          beleg: "dieses Zitat steht nicht im Text",
        },
      ],
      TRANSKRIPT,
    );
    expect(result.antworten.find((item) => item.id === "anzahl-user")?.status).toBe(
      "beantwortet",
    );
    expect(result.antworten.find((item) => item.id === "budget")?.status).toBe(
      "uebersprungen",
    );
    expect(result.antworten.find((item) => item.id === "firma")?.status).toBe(
      "offen",
    );
    expect(result.abgelehnt).toContain("firma");
  });

  it("zeigt die nächsten offenen Fragen", () => {
    const ids = naechsteFragen(leereAntworten()).map((item) => item.id);
    expect(ids).toEqual(["firma", "personen", "anzahl-user"]);
  });
});

describe("faktenAusAntworten", () => {
  it("liest die Userzahl aus dem Beleg und den Kundentyp nur bei einem eindeutigen Wort", () => {
    const antworten = leereAntworten().map((item) => {
      if (item.id === "anzahl-user") {
        return {
          ...item,
          status: "beantwortet" as const,
          text: "120",
          beleg: "betreuen etwa 120 User",
        };
      }
      if (item.id === "kundentyp") {
        return {
          ...item,
          status: "beantwortet" as const,
          text: "NPO",
          beleg: "Wir sind eine NPO.",
        };
      }
      return item;
    });
    const fakten = faktenAusAntworten(antworten);
    expect(fakten.userCount).toBe(120);
    expect(fakten.licenseMode).toBe("npo");
    expect(kundentypAusBeleg("Wir sind kommerziell und eine Stiftung")).toBeNull();
  });
});

describe("questionnaire", () => {
  it("lässt beantwortete Fragen weg", () => {
    const antworten = leereAntworten().map((item) =>
      item.id === "firma"
        ? { ...item, status: "beantwortet" as const, text: "Test", beleg: "Testfirma Presales" }
        : item,
    );
    const punkte = offeneQuestionnairePunkte(antworten);
    expect(punkte.some((item) => item.id === "firma")).toBe(false);
    expect(punkte.some((item) => item.id === "budget")).toBe(true);
    expect(questionnaireAlsText(punkte)).toContain("Budget");
  });
});
