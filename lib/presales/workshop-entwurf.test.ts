import { describe, expect, it } from "vitest";
import { leereAntworten } from "./beleg";
import type { PresalesFall } from "./fall";
import { standVon } from "./schritt-stand";
import {
  felderAusWorkshop,
  uebernehmeWorkshop,
  werteWorkshopModell,
  workshopAlsMarkdown,
} from "./workshop-entwurf";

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

describe("Workshop aus der Modellantwort", () => {
  it("wertet Ausgangslage, Agenda mit Zeit und offene Punkte aus", () => {
    const entwurf = werteWorkshopModell({
      ausgangslage: "  Testfirma Presales will 120 Arbeitsplätze betreuen lassen. ",
      ziele: " Umfang und offene Dienste klären. ",
      agenda: [
        { zeit: "09:00–09:20", punkt: " Ausgangslage " },
        { zeit: "", punkt: "   " },
        { zeit: "09:20–10:00", punkt: "Workplace" },
      ],
      themen: [" Workplace vertiefen ", ""],
      offenePunkte: [" Dienste fehlen noch. "],
    });
    expect(entwurf.ausgangslage).toBe(
      "Testfirma Presales will 120 Arbeitsplätze betreuen lassen.",
    );
    expect(entwurf.agenda).toBe("09:00–09:20  Ausgangslage\n09:20–10:00  Workplace");
    expect(entwurf.themen).toBe("Workplace vertiefen");
    expect(entwurf.offenePunkte).toBe("Dienste fehlen noch.");
  });

  it("übernimmt den bearbeiteten Entwurf in Schritt 11", () => {
    const entwurf = werteWorkshopModell({
      ausgangslage: "Ausgang aus dem Call.",
      ziele: "Ziele des Workshops.",
      agenda: [{ zeit: "09:00–09:30", punkt: "Lage" }],
      themen: ["Workplace"],
      offenePunkte: ["Dienste"],
    });
    const felder = felderAusWorkshop(entwurf);
    felder.ausgangslage = "Im Test ergänzt.";
    const next = uebernehmeWorkshop(fall(), felder);
    const stand = standVon(next, "workshop");
    expect(stand.status).toBe("erledigt");
    expect(stand.felder.ausgangslage).toBe("Im Test ergänzt.");
    expect(stand.felder.agenda).toContain("09:00–09:30");
    expect(stand.felder.themen).toBe("Workplace");
    expect(stand.felder["offene-punkte"]).toBe("Dienste");
  });

  it("schreibt die Agenda mit Zeitangaben ins Markdown", () => {
    const entwurf = werteWorkshopModell({
      ausgangslage: "Lage des Kunden.",
      ziele: "Workshop-Ziele.",
      agenda: [{ zeit: "09:00–09:30", punkt: "Ausgangslage" }],
      themen: ["Sicherheit vertiefen"],
      offenePunkte: ["Lizenzen klären"],
    });
    const markdown = workshopAlsMarkdown(entwurf);
    expect(markdown).toContain("# Workshop (CTW/CSW)");
    expect(markdown).toContain("## Agenda");
    expect(markdown).toContain("- 09:00–09:30  Ausgangslage");
    expect(markdown).toContain("- Sicherheit vertiefen");
    expect(markdown).toContain("- Lizenzen klären");
  });
});
