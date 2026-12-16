/** @vitest-environment jsdom */
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { MemoryRouter } from "react-router-dom";
import { mockApi, resetMockCalculations } from "@/lib/api/mock";
import { setApiForTests } from "@/lib/api";
import type { Calculation } from "@/lib/data/types";
import type { Benutzerprofil, Rolle } from "@/lib/profile/profil";
import { ProfilPage } from "./ProfilPage";

const approval: Calculation = {
  id: "offen-1",
  name: "Prüfung",
  customer: "Offen AG",
  contactPerson: "",
  type: "Managed Services",
  status: "in-pruefung",
  createdBy: "Ada",
  createdAt: "2026-01-01T00:00:00.000Z",
  licenseMode: "profit",
  lines: {},
};

function profile(rolle: Rolle): Benutzerprofil {
  return {
    id: "profil-1",
    name: "Loan Delessert",
    entraObjectId: "mock-object-id",
    anzeigename: "Loan Delessert",
    rolle,
    standardKundentyp: "profit",
    standardZahlungsmodell: "jaehrlichVorauszahlung",
    stundensatz: 210,
  };
}

function renderProfile(rolle: Rolle) {
  setApiForTests({
    ...mockApi,
    async getCurrentUser() {
      return {
        fullName: "Loan Delessert",
        email: "loan.delessert@isolutions.ch",
        objectId: "mock-object-id",
        tenantId: "tenant-isolutions",
      };
    },
    async ensureBenutzerprofil() {
      return profile(rolle);
    },
    async listCalculations() {
      return {
        items: [approval],
        nextSkipToken: null,
        hasMore: false,
        pageSize: 50,
        maxPageSize: 50,
      };
    },
  });
  return render(
    <MemoryRouter>
      <ProfilPage />
    </MemoryRouter>,
  );
}

describe("Profilseite", () => {
  afterEach(() => {
    cleanup();
    setApiForTests(null);
    resetMockCalculations();
  });

  it("zeigt Name und Tenant und verbirgt Freigaben für Verkäufer", async () => {
    renderProfile("verkaeufer");
    expect(await screen.findByLabelText("Name")).toHaveProperty("value", "Loan Delessert");
    expect(screen.getByLabelText("Tenant")).toHaveProperty("value", "tenant-isolutions");
    expect(screen.queryByLabelText("E-Mail")).toBeNull();
    expect(screen.getByText("Nur Admin kann die Rolle ändern.")).toBeTruthy();
    expect(screen.queryByRole("heading", { name: "Freigaben" })).toBeNull();
    expect(screen.queryByRole("button", { name: "Preisabgleich" })).toBeNull();
  });

  it("zeigt Freigaben für Lead und den Preisabgleich nur für Admin", async () => {
    renderProfile("lead");
    expect(await screen.findByRole("heading", { name: "Freigaben" })).toBeTruthy();
    expect(screen.getByText("Offen AG")).toBeTruthy();
    expect(screen.getByText("Ada")).toBeTruthy();
    expect(screen.getByRole("button", { name: "Öffnen" })).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Preisabgleich" })).toBeNull();
    cleanup();

    renderProfile("admin");
    expect(await screen.findByRole("button", { name: "Preisabgleich" })).toBeTruthy();
    expect(screen.getByRole("heading", { name: "Freigaben" })).toBeTruthy();
    expect(screen.queryByText("Nur Admin kann die Rolle ändern.")).toBeNull();
  });
});
