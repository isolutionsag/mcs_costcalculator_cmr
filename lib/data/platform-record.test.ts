import { describe, expect, it } from "vitest";
import {
  BUCHUNGSART,
  KALKULATION_STATUS,
  KALKULATION_TYP,
  LIZENZMODUS,
  POSITION_HERKUNFT,
  PREISMODELL,
  choiceToStatus,
  kalkulationToWrite,
  positionToWrite,
  rowToCalculation,
  rowToLine,
  statusToChoice,
  typeToChoice,
} from "./platform-record";

describe("Plattform-Spalten", () => {
  it("schreibt den Rabatt nach mcs_rabattinprozent und den Status Entwurf", () => {
    const row = kalkulationToWrite({
      name: "Pilot",
      customer: "Stadt Bern",
      contactPerson: "A. Meier",
      status: "entwurf",
      type: "Managed Services",
      licenseDiscountPercent: 12,
    });
    expect(row.mcs_name).toBe("Pilot");
    expect(row.mcs_kunde).toBe("Stadt Bern");
    expect(row.mcs_ansprechpartner).toBe("A. Meier");
    expect(row.mcs_status).toBe(KALKULATION_STATUS.Entwurf);
    expect(row.mcs_rabattinprozent).toBe(12);
    expect(row.mcs_typ).toBe(KALKULATION_TYP.Betrieb);
    expect(row).not.toHaveProperty("mcs_rabattlizenzenprozent");
    expect(row).not.toHaveProperty("mcs_snapshot");
  });

  it("schreibt Rahmenvertrag und den Lizenzmodus NPO", () => {
    expect(typeToChoice("Rahmenvertrag")).toBe(KALKULATION_TYP.Rahmenvertrag);
    expect(typeToChoice("Managed Services")).toBe(KALKULATION_TYP.Betrieb);
    const row = kalkulationToWrite({
      name: "Rahmen",
      customer: "Stiftung",
      contactPerson: "B. Keller",
      status: "entwurf",
      type: "Rahmenvertrag",
      licenseMode: "npo",
    });
    expect(row.mcs_typ).toBe(100000002);
    expect(row.mcs_lizenzmodus).toBe(LIZENZMODUS.NPO);
    expect(statusToChoice("in-pruefung")).toBe(KALKULATION_STATUS.PruefungOffen);
    expect(statusToChoice("fertig")).toBe(KALKULATION_STATUS.Freigegeben);
    expect(choiceToStatus(KALKULATION_STATUS.Abgeschlossen)).toBe("fertig");
    expect(choiceToStatus(KALKULATION_STATUS.Abgelehnt)).toBe("fehler");
  });

  it("speichert die Positionszeile unter mcs_newcolumn", () => {
    const row = positionToWrite("calc-1", "m365-management", {
      included: true,
      quantity: 2,
      discountPercent: 10,
      priceSnapshot: 15,
    });
    expect(row.mcs_newcolumn).toBe("m365-management");
    expect(row["mcs_KalkulationId@odata.bind"]).toBe("/mcs_kalkulations(calc-1)");
    expect(row.mcs_menge).toBe(2);
    expect(row.mcs_rabattprozent).toBe(10);
    expect(row.mcs_einzelpreis).toBe(15);
    expect(row.mcs_zeilentotal).toBe(27);
    expect(row.mcs_herkunft).toBe(POSITION_HERKUNFT.Manuell);
    expect(row).not.toHaveProperty("mcs_name");
    expect(row).not.toHaveProperty("mcs_preismodell");
    expect(row).not.toHaveProperty("mcs_buchungsart");
    expect(row).not.toHaveProperty("mcs_incidentmanagement");
  });

  it("schreibt Preismodell, NPO-Preis, Buchungsart und Incident", () => {
    const row = positionToWrite("calc-1", "m365", {
      included: true,
      quantity: 1,
      discountPercent: null,
      priceSnapshotNpo: 8.5,
      pricingModel: "pauschal",
      bookingType: "azureMonatlich",
      incidentManagement: false,
    });
    expect(row.mcs_preismodell).toBe(PREISMODELL.Pauschal);
    expect(row.mcs_npopreis).toBe(8.5);
    expect(row.mcs_buchungsart).toBe(BUCHUNGSART.AzureMonatlich);
    expect(row.mcs_incidentmanagement).toBe(false);
    const proUser = positionToWrite("calc-1", "m365", {
      included: true,
      quantity: 1,
      discountPercent: null,
      pricingModel: "pro-einheit",
      bookingType: "jaehrlichVorauszahlung",
      incidentManagement: true,
    });
    expect(proUser.mcs_preismodell).toBe(PREISMODELL.ProUser);
    expect(proUser.mcs_buchungsart).toBe(BUCHUNGSART.JaehrlichVorauszahlung);
    expect(proUser.mcs_incidentmanagement).toBe(true);
  });

  it("liest Name, Kunde und Rabatt zurück", () => {
    const calculation = rowToCalculation(
      {
        mcs_kalkulationid: "id-1",
        mcs_name: "Pilot",
        mcs_kunde: "Stadt Bern",
        mcs_ansprechpartner: "A. Meier",
        mcs_status: KALKULATION_STATUS.Entwurf,
        mcs_typ: KALKULATION_TYP.Projekt,
        mcs_lizenzmodus: LIZENZMODUS.NPO,
        mcs_rabattinprozent: 5,
        owneridname: "Loan",
        createdon: "2026-12-09",
      },
      {},
    );
    expect(calculation.name).toBe("Pilot");
    expect(calculation.customer).toBe("Stadt Bern");
    expect(calculation.type).toBe("Projekt");
    expect(calculation.licenseMode).toBe("npo");
    expect(calculation.status).toBe("entwurf");
    expect(calculation.licenseDiscountPercent).toBe(5);
    const line = rowToLine({
      mcs_newcolumn: "m365",
      mcs_menge: 3,
      mcs_preismodell: PREISMODELL.ProUser,
      mcs_npopreis: 4,
      mcs_buchungsart: BUCHUNGSART.MonatlichVerpflichtung,
      mcs_incidentmanagement: false,
    });
    expect(line?.line.pricingModel).toBe("pro-einheit");
    expect(line?.line.priceSnapshotNpo).toBe(4);
    expect(line?.line.bookingType).toBe("monatlichVerpflichtung");
    expect(line?.line.incidentManagement).toBe(false);
    const rahmen = rowToCalculation({ mcs_typ: KALKULATION_TYP.Rahmenvertrag }, {});
    expect(rahmen.type).toBe("Rahmenvertrag");
    expect(rahmen.licenseMode).toBe("profit");
  });
});
