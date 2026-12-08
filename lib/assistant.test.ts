import { describe, expect, it } from "vitest";
import { applyAssistantMessage, createAssistantDraft } from "./assistant";

describe("applyAssistantMessage", () => {
  it("setzt User-Anzahl aus «120 User»", () => {
    const draft = createAssistantDraft();
    const result = applyAssistantMessage(draft, "120 User");
    expect(result.recognized).toBe(true);
    expect(result.calculation.lines["m365-management"]?.quantity).toBe(120);
    expect(result.calculation.lines.telefonie?.quantity).toBe(120);
    expect(result.changedBausteinIds).toContain("m365-management");
    expect(result.reply).toMatch(/120/);
  });

  it("erhöht bei «mehr User»", () => {
    const draft = createAssistantDraft();
    draft.lines["m365-management"] = {
      included: true,
      quantity: 100,
      discountPercent: null,
    };
    const result = applyAssistantMessage(draft, "mehr User bitte");
    expect(result.recognized).toBe(true);
    expect(result.calculation.lines["m365-management"]?.quantity).toBe(120);
  });

  it("wählt Endpoint ab bei «ohne Endpoint»", () => {
    const draft = createAssistantDraft();
    const result = applyAssistantMessage(draft, "ohne Endpoint");
    expect(result.recognized).toBe(true);
    expect(result.calculation.lines["endpoint-management"]?.included).toBe(
      false,
    );
  });

  it("fügt Defender hinzu", () => {
    const draft = createAssistantDraft();
    const result = applyAssistantMessage(draft, "Defender dazu");
    expect(result.recognized).toBe(true);
    expect(
      result.calculation.lines["microsoft-defender-for-endpoint-p2"]?.included,
    ).toBe(true);
    expect(
      result.calculation.lines["microsoft-defender-for-office-365-plan-2"]
        ?.included,
    ).toBe(true);
  });

  it("setzt 10 Prozent Rabatt auf Lizenzen", () => {
    const draft = createAssistantDraft();
    const result = applyAssistantMessage(
      draft,
      "10 Prozent Rabatt auf Lizenzen",
    );
    expect(result.recognized).toBe(true);
    expect(
      result.calculation.lines["microsoft-365-e3-mit-teams"]?.discountPercent,
    ).toBe(10);
    expect(
      result.calculation.lines["microsoft-365-e3-mit-teams"]?.included,
    ).toBe(true);
  });

  it("kombiniert mehrere Schlüsselwörter", () => {
    const draft = createAssistantDraft();
    const result = applyAssistantMessage(
      draft,
      "120 User, ohne Endpoint, 10 Prozent Rabatt auf Lizenzen",
    );
    expect(result.recognized).toBe(true);
    expect(result.calculation.lines["m365-management"]?.quantity).toBe(120);
    expect(result.calculation.lines["endpoint-management"]?.included).toBe(
      false,
    );
    expect(
      result.calculation.lines["microsoft-365-e3-mit-teams"]?.discountPercent,
    ).toBe(10);
  });

  it("fragt nach bei unklarer Eingabe", () => {
    const draft = createAssistantDraft();
    const result = applyAssistantMessage(draft, "mach irgendwas cooles");
    expect(result.recognized).toBe(false);
    expect(result.changedBausteinIds).toHaveLength(0);
    expect(result.reply.toLowerCase()).toMatch(/nicht/);
  });
});
