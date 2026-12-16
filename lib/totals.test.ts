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

  it("nimmt User Help Desk und Security Level nicht automatisch auf", () => {
    const draft = createAssistantDraft();
    expect(draft.lines["user-help-desk"]?.included).toBe(false);
    expect(draft.lines["security-level"]?.included).toBe(false);
    const ids = buildSummarySections(draft, {
      omitEmpty: true,
      scope: "selection",
    }).flatMap((section) => section.lines.map((line) => line.baustein.id));
    expect(ids).not.toContain("user-help-desk");
    expect(ids).not.toContain("security-level");
  });

  it("zeigt gesetzte Null-Positionen nur unter Alles, nicht in der Abrechnung", () => {
    const draft = createAssistantDraft();
    draft.lines["intune-management"] = {
      included: true,
      quantity: 90,
      discountPercent: null,
      incidentManagement: true,
    };
    draft.lines["user-help-desk"] = {
      included: true,
      quantity: 1,
      discountPercent: null,
      selectedOptionId: "spoc-support",
    };
    draft.lines["security-level"] = {
      included: true,
      quantity: 1,
      discountPercent: null,
      selectedOptionId: "basic",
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
