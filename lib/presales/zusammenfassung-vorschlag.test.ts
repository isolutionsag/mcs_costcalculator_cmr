import { describe, expect, it } from "vitest";
import { leereAntworten } from "./beleg";
import type { PresalesFall } from "./fall";
import { standVon } from "./schritt-stand";
import {
  uebernehmeZusammenfassung,
  werteZusammenfassungModell,
} from "./zusammenfassung-vorschlag";

function fall(): PresalesFall {
  return {
    id: "presales-test",
    opportunityName: "Presales Test",
    customer: "Testfirma Presales",
    accountId: null,
    datum: "2026-12-16T08:00:00.000Z",
    status: "gespraech",
    geschlossen: false,
    zusammenfassung: "Der Kunde braucht 120 Arbeitsplätze.",
    antworten: leereAntworten(),
    transcript: "",
    calculationId: null,
    schritte: {
      zusammenfassung: {
        status: "erledigt",
        felder: {
          zusammenfassung: "Der Kunde braucht 120 Arbeitsplätze.",
          "offene-fragen": "Timing ist noch offen.",
        },
        entscheidung: null,
        uebersprungenDurch: null,
      },
    },
  };
}

describe("Zusammenfassung aus späteren Notizen", () => {
  it("übernimmt den bearbeiteten Vorschlag erst in Schritt 2", () => {
    const roh = werteZusammenfassungModell({
      zusammenfassung: "  Der Kunde braucht 120 Arbeitsplätze. Im Follow-up ist das Budget bestätigt. ",
      offeneFragen: " Dienste fehlen noch. ",
    });
    const next = uebernehmeZusammenfassung(fall(), roh);
    expect(standVon(next, "zusammenfassung").status).toBe("erledigt");
    expect(standVon(next, "zusammenfassung").felder.zusammenfassung).toContain(
      "Budget bestätigt",
    );
    expect(standVon(next, "zusammenfassung").felder["offene-fragen"]).toBe("Dienste fehlen noch.");
    expect(next.zusammenfassung).toContain("Budget bestätigt");
  });
});
