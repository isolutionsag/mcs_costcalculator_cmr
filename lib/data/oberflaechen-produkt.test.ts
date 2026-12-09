import { describe, expect, it } from "vitest";
import { filterProdukte, produktToBaustein, type OberflaechenProdukt } from "./oberflaechen-produkt";

function row(patch: Partial<OberflaechenProdukt> = {}): OberflaechenProdukt {
  return {
    id: "1",
    name: "Microsoft 365 F3",
    sektor: "Lizenzen",
    art: "Lizenz",
    einheit: "pro User und Monat",
    kundentyp: "Kommerziell",
    zahlungsmodell: "Yearly Prepaid",
    verkaufspreis: 10,
    mindestmenge: null,
    mindestpreis: null,
    voraussetzung: "",
    bemerkung: "",
    rabattfaehig: true,
    aktiv: true,
    ...patch,
  };
}

describe("Produktfilter", () => {
  const rows = [
    row(),
    row({ id: "2", name: "Intune", art: "Baustein", sektor: "WaaS Management", zahlungsmodell: "", aktiv: false }),
    row({ id: "3", name: "Cyber Defense", art: "Service", sektor: "Cybersecurity", kundentyp: "Beide", zahlungsmodell: "" }),
  ];

  it("zeigt nur aktive Zeilen und filtert Sektor, Art, Kundentyp, Zahlungsmodell und Suche", () => {
    expect(filterProdukte(rows).map((item) => item.id)).toEqual(["1", "3"]);
    expect(filterProdukte(rows, { sektor: "Lizenzen" })).toHaveLength(1);
    expect(filterProdukte(rows, { art: "Service" })[0]?.name).toBe("Cyber Defense");
    expect(filterProdukte(rows, { kundentyp: "Beide" })).toHaveLength(1);
    expect(filterProdukte(rows, { zahlungsmodell: "ohne" })).toHaveLength(1);
    expect(filterProdukte(rows, { query: "f3" })).toHaveLength(1);
  });

  it("legt eine Lizenz auf den Lizenzschritt", () => {
    const baustein = produktToBaustein(row());
    expect(baustein.sectorId).toBe("waas");
    expect(baustein.product).toBe("Lizenzen");
    expect(baustein.bookingPrices?.kommerziell?.jaehrlichVorauszahlung).toBe(10);
  });
});
