import { beforeEach, describe, expect, it } from "vitest";
import { mockApi, resetMockCalculations } from "./mock";
import type { McsApi } from "./contract";

/**
 * Gemeinsamer Vertragstest — gegen Mock (lokal).
 * Dieselbe Suite kann später gegen eine Dataverse-Testumgebung laufen,
 * sobald Services generiert sind (gleiche McsApi-Signatur).
 */
function runContractSuite(api: McsApi, label: string) {
  describe(`McsApi Vertrag (${label})`, () => {
    beforeEach(() => {
      resetMockCalculations();
    });

    it("liefert aktuellen Benutzer", async () => {
      const user = await api.getCurrentUser();
      expect(user.fullName.length).toBeGreaterThan(0);
      expect(user.email.length).toBeGreaterThan(0);
    });

    it("listet Sektoren, Schritte und Bausteine", async () => {
      const sectors = await api.listSectors();
      const steps = await api.listSteps();
      const items = await api.listBausteine();
      expect(sectors.length).toBeGreaterThan(0);
      expect(steps.length).toBeGreaterThan(0);
      expect(items.some((b) => b.name.includes("Microsoft 365 Management"))).toBe(
        true,
      );
      const betrieb = items.filter((b) => b.product === "Betrieb");
      expect(betrieb).toHaveLength(8);
      expect(betrieb.some((b) => b.id === "intune-management")).toBe(true);
      expect(betrieb.some((b) => b.id === "endpoint-management")).toBe(true);
      const lizenzen = items.filter((b) => b.product === "Lizenzen");
      const addons = items.filter((b) => b.product === "Addons");
      const services = items.filter(
        (b) => b.sectorId === "waas" && b.product === "Services",
      );
      expect(lizenzen.length).toBe(19);
      expect(addons.length).toBe(24);
      // 8 Katalog-Services WaaS (ohne Support Level) + 4 NEW-WAAS Stundenpools
      expect(services.length).toBe(12);
      const aoaasServices = items.filter(
        (b) => b.sectorId === "aoaas" && b.product === "Services",
      );
      const aoaasPositionen = items.filter(
        (b) => b.sectorId === "aoaas" && b.product === "Positionen",
      );
      expect(aoaasServices.length).toBe(29);
      expect(aoaasPositionen.length).toBe(16);
      const cyberServices = items.filter(
        (b) => b.sectorId === "cybersecurity" && b.product === "Services",
      );
      const cyberPositionen = items.filter(
        (b) => b.sectorId === "cybersecurity" && b.product === "Positionen",
      );
      // 7 aus lizenzen-extrakt + 9 Cyber-Defense-Staffel (+ ab 800) + 2 CT-Services
      expect(cyberServices.length).toBe(18);
      expect(cyberPositionen.length).toBe(9);
      expect(sectors.some((s) => s.id === "weitere")).toBe(true);
      expect(items.every((b) => !b.name.includes("Beispiel"))).toBe(true);
      expect(
        betrieb.every(
          (b) =>
            !/\b(S|M|L|XL)\b/.test(b.name) &&
            !b.name.toLowerCase().includes("incident management"),
        ),
      ).toBe(true);
      const abh = betrieb.find((b) => b.id === "advanced-business-hours");
      expect(abh?.pricingModel).toBe("pauschal");
      expect(abh?.flatPrice).toBe(900);
      expect(abh?.typ).toBe("ja_nein");
      const m365 = betrieb.find((b) => b.id === "m365-management");
      expect(m365?.incidentSwitch).toBe(true);
      expect(m365?.priceInklIncident).toBe(16.68);
      expect(m365?.priceExklIncident).toBe(9.77);
      const uhd = betrieb.find((b) => b.id === "user-help-desk");
      expect(uhd?.typ).toBe("auswahl");
      expect(uhd?.auspraegungen?.map((o) => o.name)).toEqual([
        "User Help Desk",
        "SPOC Support",
      ]);
    });

    it("legt Kalkulation an und liest sie wieder", async () => {
      const created = await api.createCalculation({
        name: "Vertragstest",
        customer: "Test AG",
        contactPerson: "Max",
      });
      expect(created.status).toBe("entwurf");
      const loaded = await api.getCalculation(created.id);
      expect(loaded?.name).toBe("Vertragstest");
    });

    it("paginiert mit skipToken / Seitenmarken", async () => {
      for (let i = 0; i < 3; i += 1) {
        await api.createCalculation({
          name: `Seite ${i}`,
          customer: "Pager AG",
          contactPerson: "",
        });
      }
      const page1 = await api.listCalculations({
        query: "Seite",
        pageSize: 2,
      });
      expect(page1.items.length).toBeLessThanOrEqual(2);
      expect(page1.maxPageSize).toBeGreaterThan(0);
      if (page1.hasMore) {
        expect(page1.nextSkipToken).toBeTruthy();
        const page2 = await api.listCalculations({
          query: "Seite",
          pageSize: 2,
          skipToken: page1.nextSkipToken,
        });
        expect(page2.items[0]?.id).not.toBe(page1.items[0]?.id);
      }
    });

    it("verweigert Schreiben nach Einreichen", async () => {
      const created = await api.createCalculation({
        name: "Einreichen-Test",
        customer: "Test",
        contactPerson: "",
      });
      await api.submitCalculation(created.id);
      await expect(
        api.updateCalculation(created.id, { name: "Hack" }),
      ).rejects.toMatchObject({ code: "readonly" });
    });

    it("schreibt nur übergebene Zeilen", async () => {
      const created = await api.createCalculation({
        name: "Zeilen-Test",
        customer: "Test",
        contactPerson: "",
      });
      await api.upsertCalculationLines(created.id, [
        {
          bausteinId: "cyber-pos-ct-cy-01-labeling-dlp",
          line: { included: true, quantity: 99, discountPercent: null },
        },
      ]);
      const loaded = await api.getCalculation(created.id);
      expect(loaded?.lines["cyber-pos-ct-cy-01-labeling-dlp"]?.quantity).toBe(
        99,
      );
    });
  });
}

runContractSuite(mockApi, "mock");
