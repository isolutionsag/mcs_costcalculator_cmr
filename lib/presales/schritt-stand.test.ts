import { describe, expect, it } from "vitest";
import { leereAntworten } from "./beleg";
import type { PresalesFall } from "./fall";
import { PROZESS_SCHRITTE } from "./prozess-schritte";
import {
  bereitsErfasst,
  kontextFuerAgent,
  setzeEntscheidung,
  speichereFelder,
  statusAnzeigen,
  ueberspringeOptional,
} from "./schritt-stand";

function fall(): PresalesFall {
  return {
    id: "opp-1",
    opportunityName: "Presales Test",
    customer: "Testfirma",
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

describe("Prozess-Schritte", () => {
  it("speichert Felder und behält den Status über ein erneutes Lesen", () => {
    const gespeichert = speichereFelder(
      fall(),
      "zusammenfassung",
      { zusammenfassung: "Der Kunde braucht 120 Arbeitsplätze.", "offene-fragen": "" },
      false,
    );
    const schritt = PROZESS_SCHRITTE.find((item) => item.id === "zusammenfassung");
    expect(schritt).toBeTruthy();
    expect(statusAnzeigen(gespeichert, schritt!)).toBe("in-arbeit");
    expect(gespeichert.schritte?.zusammenfassung.felder.zusammenfassung).toContain("120");

    const abgeschlossen = speichereFelder(
      gespeichert,
      "zusammenfassung",
      gespeichert.schritte!.zusammenfassung.felder,
      true,
    );
    expect(statusAnzeigen(abgeschlossen, schritt!)).toBe("erledigt");
  });

  it("überspringt den Folgeschritt bei Nein und öffnet ihn bei Ja wieder", () => {
    const mitInhalt = speichereFelder(
      fall(),
      "follow-up",
      { "geklaerte-fragen": "Budget ist geklärt.", notizen: "" },
      false,
    );
    const nein = setzeEntscheidung(mitInhalt, "entscheid-follow-up", "nein");
    const followUp = PROZESS_SCHRITTE.find((item) => item.id === "follow-up")!;
    expect(statusAnzeigen(nein, followUp)).toBe("uebersprungen");

    const ja = setzeEntscheidung(nein, "entscheid-follow-up", "ja");
    expect(statusAnzeigen(ja, followUp)).toBe("in-arbeit");
    expect(ja.schritte?.["follow-up"].felder["geklaerte-fragen"]).toBe("Budget ist geklärt.");
  });

  it("schliesst die Opportunity bei Nein und überspringt den Rest", () => {
    const nein = setzeEntscheidung(fall(), "entscheid-weiter", "nein", {
      begruendung: "Kein Bedarf.",
    });
    expect(nein.geschlossen).toBe(true);
    expect(nein.status).toBe("abgeschlossen");
    const angebot = PROZESS_SCHRITTE.find((item) => item.id === "angebot")!;
    expect(statusAnzeigen(nein, angebot)).toBe("uebersprungen");

    const ja = setzeEntscheidung(nein, "entscheid-weiter", "ja", { begruendung: "Doch." });
    expect(ja.geschlossen).toBe(false);
    expect(statusAnzeigen(ja, angebot)).toBe("offen");
  });

  it("zeigt frühere Antworten im nächsten Schritt und im AI-Kontext", () => {
    let aktuell = fall();
    aktuell = {
      ...aktuell,
      antworten: aktuell.antworten.map((antwort) =>
        antwort.id === "budget"
          ? { ...antwort, status: "beantwortet", text: "Budget 80'000", beleg: "Budget 80'000 im Call" }
          : antwort,
      ),
    };
    aktuell = speichereFelder(
      aktuell,
      "zusammenfassung",
      { zusammenfassung: "Kurz der Call.", "offene-fragen": "Timing" },
      true,
    );
    const spaeter = bereitsErfasst(aktuell, 8);
    expect(spaeter.some((punkt) => punkt.wert === "Budget 80'000")).toBe(true);
    expect(spaeter.some((punkt) => punkt.wert === "Kurz der Call.")).toBe(true);
    expect(spaeter.some((punkt) => punkt.schritt === "Richtpreis-Angebot")).toBe(false);

    const kontext = kontextFuerAgent(aktuell);
    expect(kontext).toContain("Presales Test");
    expect(kontext).toContain("Budget 80'000");
    expect(kontext).toContain("Kurz der Call.");
    expect(kontext).toContain("2. Zusammenfassung des Calls: Erledigt");
  });

  it("lässt einen optionalen Schritt überspringen", () => {
    const next = ueberspringeOptional(fall(), "workshop");
    const workshop = PROZESS_SCHRITTE.find((item) => item.id === "workshop")!;
    expect(statusAnzeigen(next, workshop)).toBe("uebersprungen");
  });

  it("hat die Schrittnamen genau einmal als Konfiguration", () => {
    expect(PROZESS_SCHRITTE.map((schritt) => schritt.nummer)).toEqual(
      PROZESS_SCHRITTE.map((_, index) => index + 1),
    );
    expect(PROZESS_SCHRITTE.map((schritt) => schritt.name)).toContain("Discovery Call");
    expect(PROZESS_SCHRITTE.map((schritt) => schritt.name)).toContain("Angebot");
    expect(PROZESS_SCHRITTE).toHaveLength(15);
  });
});