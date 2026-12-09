import { describe, expect, it } from "vitest";
import { katalogZeilen, toProduktRecord } from "./import-produkte";

describe("Katalogzeilen für mcs_produkt", () => {
  it("bildet Choice-Werte aus dem generierten Modell", () => {
    const rows = katalogZeilen();
    expect(rows.length).toBeGreaterThan(0);
    const license = rows.find((row) => row.Name === "Microsoft 365 F3 (mit Teams)");
    expect(license).toBeDefined();
    const record = toProduktRecord(license!);
    expect(record.mcs_sektor).toBe(100000002);
    expect(record.mcs_art).toBe(100000000);
    expect(record.mcs_einheit).toBe(100000000);
    expect(record.mcs_kundentyp).toBe(100000000);
    expect(record.mcs_zahlungsmodell).toBe(100000000);
    expect(record.mcs_rabattfaehig).toBe(true);
    expect(record.statecode).toBe(0);
    expect(record).not.toHaveProperty("mcs_managedservicepreis");
  });

  it("hält die Katalogregeln für Rabatt, Staffel, Mindestpreis und Incident", () => {
    const rows = katalogZeilen();
    const ahead = rows.find((row) => row.Name.startsWith("ahead Internet Lizenz"));
    expect(ahead?.Mindestmenge).toBe(50);
    expect(ahead?.Mindestpreis).toBe(400);
    expect(ahead?.Rabattfaehig).toBe("Nein");

    const copilot = rows.filter((row) => row.Name.includes("Copilot") && row.Art === "Lizenz");
    expect(copilot.length).toBeGreaterThan(0);
    expect(copilot.every((row) => row.Rabattfaehig === "Nein")).toBe(true);

    const f3 = rows.filter((row) => row.Name === "Microsoft 365 F3 (mit Teams)");
    expect(new Set(f3.map((row) => row.Kundentyp))).toEqual(new Set(["Kommerziell", "NPO"]));
    expect(f3.some((row) => row.Zahlungsmodell === "Yearly Prepaid")).toBe(true);

    expect(rows.some((row) => /ab\s*800/i.test(row.Name))).toBe(false);
    const staffel = rows.find((row) => row.Name.includes("1–20"));
    expect(staffel?.Verkaufspreis).toBe(35);
    expect(staffel?.Voraussetzung).toBe(
      "Business Premium inkl. Defender Suite, ab 50 Mitarbeitenden",
    );

    const inkl = rows.find((row) => row.Name === "Microsoft 365 Management mit Incident Management");
    const exkl = rows.find((row) => row.Name === "Microsoft 365 Management ohne Incident Management");
    expect(inkl?.Verkaufspreis).toBe(16.68);
    expect(exkl?.Verkaufspreis).toBe(9.77);
    expect(inkl?.Art).toBe("Baustein");

    expect(rows.some((row) => row.Name.startsWith("Intune Management"))).toBe(false);
    expect(rows.some((row) => row.Name.startsWith("Endpoint Management"))).toBe(false);
    const zusammen = rows.filter((row) => row.Name.startsWith("Intune und Endpoint Management"));
    expect(zusammen.map((row) => row.Verkaufspreis).sort()).toEqual([22.59, 38.59]);

    const security = rows.filter((row) => row.Name.includes("Security Level"));
    const isae = rows.filter((row) => row.Name.includes("ISAE3402"));
    expect(security.map((row) => `${row.Name}=${row.Verkaufspreis ?? "leer"}`).sort()).toEqual([
      "Security Level: Advanced=leer",
      "Security Level=0",
    ]);
    expect(isae.map((row) => row.Verkaufspreis ?? row.Mindestpreis)).toEqual([600]);

    const basis = rows.find((row) => row.Name.startsWith("AOaaS Basis Service"));
    expect(basis?.Einheit).toBe("pauschal pro Monat");
    expect(rows.every((row) => row["Managed-Service-Preis"] == null)).toBe(true);
  });
});
