import { describe, expect, it } from "vitest";
import { createAssistantDraft } from "./assistant";
import { buildSummarySections } from "./totals";

describe("buildSummarySections", () => {
  it("zeigt Betrieb-Zeilen, die in keinem Schritt stehen", () => {
    const draft = createAssistantDraft();
    draft.lines["intune-management"] = {
      included: true,
      quantity: 90,
      discountPercent: null,
      incidentManagement: true,
    };

    const sections = buildSummarySections(draft, { omitEmpty: true });
    const betrieb = sections.find((section) => section.title === "Betrieb");
    expect(betrieb?.lines.map((line) => line.baustein.id)).toContain(
      "intune-management",
    );
    expect(betrieb?.subtotal).toBeGreaterThan(0);
    expect(sections.some((section) => section.lines.length === 0)).toBe(false);
  });

  it("zeigt gesetzte Null-Positionen nur unter Alles, nicht in der Abrechnung", () => {
    const draft = createAssistantDraft();
    draft.lines["intune-management"] = {
      included: true,
      quantity: 90,
      discountPercent: null,
      incidentManagement: true,
    };

    const ids = (scope: "selection" | "billed") =>
      buildSummarySections(draft, { omitEmpty: true, scope }).flatMap(
        (section) => section.lines.map((line) => line.baustein.id),
      );

    expect(ids("selection")).toEqual(
      expect.arrayContaining([
        "intune-management",
        "user-help-desk",
        "security-level",
      ]),
    );
    expect(ids("billed")).toContain("intune-management");
    expect(ids("billed")).not.toContain("user-help-desk");
    expect(ids("billed")).not.toContain("security-level");
  });
});
