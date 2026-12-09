import { describe, expect, it } from "vitest";
import { searchCustomers } from "./repository";

describe("searchCustomers", () => {
  it("findet Mock-Kunden am Namen, ohne Tenant", async () => {
    const hits = await searchCustomers("stadt", "mock");
    expect(hits.map((item) => item.name)).toEqual(["Stadt Bern"]);
  });

  it("bleibt bei fehlender Variable auf mock", async () => {
    const hits = await searchCustomers("horizon", undefined);
    expect(hits.map((item) => item.name)).toEqual(["Stiftung Horizon"]);
  });
});
