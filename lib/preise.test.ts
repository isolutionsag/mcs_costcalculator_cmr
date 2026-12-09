import { describe, expect, it } from "vitest";
import {
  aheadInternetMonat,
  azureConsumptionRabattProzent,
  cyberDefensePreis,
  lizenzPortfolio,
  lizenzrabattProzent,
  m365ManagementMonat,
} from "./preise";

describe("Microsoft 365 Management, Variante D", () => {
  it("rechnet die Beispiele", () => {
    expect(m365ManagementMonat(20)).toBe(700);
    expect(m365ManagementMonat(100)).toBe(1500);
    expect(m365ManagementMonat(300)).toBe(2931);
    expect(m365ManagementMonat(1500)).toBe(3750);
  });

  it("hebt Mengen unter 20 User auf die Mindestabnahme", () => {
    expect(m365ManagementMonat(1)).toBe(700);
    expect(m365ManagementMonat(0)).toBe(0);
  });
});

describe("Cyber Defense Staffel", () => {
  it("gilt der Stufenpreis für alle Mitarbeitenden", () => {
    expect(cyberDefensePreis(20)).toMatchObject({ preisProUser: 35, total: 700, warnung: true });
    expect(cyberDefensePreis(50)).toMatchObject({ preisProUser: 30.5, total: 1525, warnung: false });
    expect(cyberDefensePreis(51).preisProUser).toBe(27.8);
    expect(cyberDefensePreis(100).preisProUser).toBe(25.4);
    expect(cyberDefensePreis(200).preisProUser).toBe(23.9);
    expect(cyberDefensePreis(300).preisProUser).toBe(22.4);
    expect(cyberDefensePreis(400).preisProUser).toBe(21.2);
    expect(cyberDefensePreis(500).preisProUser).toBe(19.9);
    expect(cyberDefensePreis(799).preisProUser).toBe(19.9);
  });

  it("lässt ab 800 offen und warnt unter 50, ohne zu blockieren", () => {
    expect(cyberDefensePreis(49).warnung).toBe(true);
    expect(cyberDefensePreis(49).total).toBe(1494.5);
    expect(cyberDefensePreis(800)).toMatchObject({ preisProUser: null, total: null, offen: true });
  });
});

describe("ahead Internet Lizenz", () => {
  it("nimmt das Maximum aus Menge mal 8 und 400", () => {
    expect(aheadInternetMonat(20)).toBe(400);
    expect(aheadInternetMonat(50)).toBe(400);
    expect(aheadInternetMonat(51)).toBe(408);
  });
});

describe("Lizenzrabatt", () => {
  it("trifft die Schwellen", () => {
    expect(lizenzrabattProzent(49_999, "kommerziell")).toBe(0);
    expect(lizenzrabattProzent(50_001, "kommerziell")).toBe(5);
    expect(lizenzrabattProzent(200_001, "kommerziell")).toBe(10);
    expect(lizenzrabattProzent(400_001, "kommerziell")).toBe(15);
    expect(lizenzrabattProzent(49_999, "npo")).toBe(0);
    expect(lizenzrabattProzent(50_001, "npo")).toBe(5);
    expect(lizenzrabattProzent(400_001, "npo")).toBe(5);
  });

  it("lässt nicht rabattfähige Positionen aus Schwelle und Rabatt", () => {
    const portfolio = lizenzPortfolio("kommerziell", [
      { jahresbetrag: 50_001, rabattfaehig: true },
      { jahresbetrag: 10_000, rabattfaehig: false },
    ]);
    expect(portfolio.schwelle).toBe(50_001);
    expect(portfolio.prozent).toBe(5);
    expect(portfolio.rabatt).toBe(2500.05);
    expect(portfolio.netto).toBe(57_500.95);
  });

  it("gibt Azure Consumption ab 50'001 fünf Prozent", () => {
    expect(azureConsumptionRabattProzent(49_999)).toBe(0);
    expect(azureConsumptionRabattProzent(50_001)).toBe(5);
  });
});
