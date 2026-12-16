import { beforeEach, describe, expect, it } from "vitest";
import { mockApi, resetMockCalculations, setMockProfileForTests } from "@/lib/api/mock";
import {
  applyProfilePatch,
  canEditRole,
  canPreisabgleich,
  catalogDiscountCeiling,
  defaultsForNewCalculation,
  discountBand,
  ensureProfile,
  newBenutzerprofil,
  showsApprovals,
  submitAllowed,
  type Benutzerprofil,
} from "./profil";

const user = { fullName: "Loan Delessert", objectId: "oid-1" };

function adminProfile(base: Benutzerprofil): Benutzerprofil {
  return { ...base, rolle: "admin" };
}

describe("Benutzerprofil", () => {
  beforeEach(() => {
    resetMockCalculations();
  });

  it("legt beim ersten Öffnen ein Profil mit Rolle Verkäufer an", async () => {
    const created = ensureProfile(null, user);
    expect(created.created).toBe(true);
    expect(created.profile.rolle).toBe("verkaeufer");
    expect(created.profile.anzeigename).toBe("Loan Delessert");
    expect(created.profile.entraObjectId).toBe("oid-1");

    const again = ensureProfile(created.profile, user);
    expect(again.created).toBe(false);
    expect(again.profile).toBe(created.profile);

    const first = await mockApi.ensureBenutzerprofil();
    expect(first.rolle).toBe("verkaeufer");
    expect(first.anzeigename).toBe("Loan Delessert");
    const second = await mockApi.ensureBenutzerprofil();
    expect(second.id).toBe(first.id);
  });

  it("ändert die Rolle nur als Admin", async () => {
    expect(canEditRole("verkaeufer")).toBe(false);
    expect(canEditRole("lead")).toBe(false);
    expect(canEditRole("admin")).toBe(true);

    const seller = newBenutzerprofil(user, "profil-1");
    expect(applyProfilePatch(seller, { rolle: "lead" }).ok).toBe(false);
    expect(applyProfilePatch(adminProfile(seller), { rolle: "lead" })).toMatchObject({
      ok: true,
      profile: { rolle: "lead" },
    });

    const current = await mockApi.ensureBenutzerprofil();
    await expect(mockApi.saveBenutzerprofil({ rolle: "admin" })).rejects.toMatchObject({
      code: "forbidden",
    });
    setMockProfileForTests(adminProfile(current));
    const saved = await mockApi.saveBenutzerprofil({ rolle: "lead" });
    expect(saved.rolle).toBe("lead");
  });

  it("zeigt Freigaben nur für Lead und Admin", () => {
    expect(showsApprovals("verkaeufer")).toBe(false);
    expect(showsApprovals("lead")).toBe(true);
    expect(showsApprovals("admin")).toBe(true);
    expect(canPreisabgleich("lead")).toBe(false);
    expect(canPreisabgleich("admin")).toBe(true);
  });

  it("übernimmt die Vorbelegung in eine neue Kalkulation", async () => {
    const profil = newBenutzerprofil(user, "profil-1");
    profil.standardKundentyp = "npo";
    profil.standardZahlungsmodell = "monatlichVerpflichtung";
    profil.anzeigename = "Ada Beispiel";
    expect(defaultsForNewCalculation(profil)).toEqual({
      licenseMode: "npo",
      defaultBookingType: "monatlichVerpflichtung",
      createdBy: "Ada Beispiel",
    });

    const createdProfile = await mockApi.ensureBenutzerprofil();
    setMockProfileForTests({ ...createdProfile, ...profil, id: createdProfile.id, entraObjectId: createdProfile.entraObjectId });
    const created = await mockApi.createCalculation({
      name: "Neu",
      customer: "Kunde AG",
      contactPerson: "Max",
    });
    expect(created.licenseMode).toBe("npo");
    expect(created.defaultBookingType).toBe("monatlichVerpflichtung");
    expect(created.createdBy).toBe("Ada Beispiel");
  });

  it("sperrt rote Rabatte für jede Rolle und lässt Grün einreichen", () => {
    const ceiling = catalogDiscountCeiling("profit");
    expect(discountBand(5, 5, ceiling)).toBe("gruen");
    expect(discountBand(10, 5, ceiling)).toBe("freigabe");
    expect(discountBand(16, 5, ceiling)).toBe("rot");
    expect(submitAllowed("gruen", false)).toBe(true);
    expect(submitAllowed("freigabe", false)).toBe(false);
    expect(submitAllowed("freigabe", true)).toBe(true);
    expect(submitAllowed("rot", true)).toBe(false);
    expect(catalogDiscountCeiling("npo")).toBe(5);
  });
});
