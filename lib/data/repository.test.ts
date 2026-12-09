import { beforeEach, describe, expect, it, vi } from "vitest";

const listRecords = vi.hoisted(() => vi.fn());

vi.mock("../../generated/services/AccountsService", () => ({
  default: { ListRecords: listRecords },
}));

import { searchCustomers } from "./repository";

describe("searchCustomers", () => {
  beforeEach(() => {
    listRecords.mockReset();
  });

  it("findet Mock-Kunden am Namen, ohne Tenant", async () => {
    const hits = await searchCustomers("stadt", "mock");
    expect(hits.map((item) => item.name)).toEqual(["Stadt Bern"]);
    expect(listRecords).not.toHaveBeenCalled();
  });

  it("bleibt bei fehlender Variable auf mock", async () => {
    const hits = await searchCustomers("horizon", undefined);
    expect(hits.map((item) => item.name)).toEqual(["Stiftung Horizon"]);
  });

  it("zeigt ohne Suchtext die Beispielkunden", async () => {
    const hits = await searchCustomers("", "mock");
    expect(hits.map((item) => item.name)).toEqual([
      "Energie Süd AG",
      "Kanton Zug",
      "Retail AG",
      "Stadt Bern",
      "Stiftung Horizon",
    ]);
  });

  it("lässt dataverse bei den Beispielkunden", async () => {
    const hits = await searchCustomers("bern", "dataverse");
    expect(hits.map((item) => item.name)).toEqual(["Stadt Bern"]);
  });

  it("liest auf platform account und übernimmt die accountid", async () => {
    listRecords.mockResolvedValue({
      success: true,
      data: {
        value: [{ accountid: "acc-stadt", name: "Stadt Bern" }],
      },
    });
    const hits = await searchCustomers("stadt", "platform");
    expect(listRecords).toHaveBeenCalledWith({
      $select: "accountid,name",
      $filter: "statecode eq 0 and contains(name,'stadt')",
      $orderby: "name asc",
      $top: 50,
    });
    expect(hits).toEqual([{ id: "acc-stadt", name: "Stadt Bern" }]);
  });

  it("gibt eine abgelehnte CRM-Lesung als Fehlermeldung weiter", async () => {
    listRecords.mockResolvedValue({
      success: false,
      error: new Error("Principal user is missing prvReadAccount privilege."),
    });
    await expect(searchCustomers("stadt", "platform")).rejects.toThrow(
      "Principal user is missing prvReadAccount privilege.",
    );
  });
});
