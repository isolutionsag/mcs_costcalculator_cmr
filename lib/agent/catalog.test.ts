import { describe, expect, it } from "vitest";
import { AGENT_ALIASES } from "./aliases";
import { agentBausteinById, buildAgentSystemPrompt, buildRecognitionPrompt } from "./catalog";

describe("Agent-Katalog", () => {
  it("kennt jede Alias-id", () => {
    for (const id of Object.keys(AGENT_ALIASES)) {
      expect(agentBausteinById(id)?.id).toBe(id);
    }
  });

  it("beschreibt das Erkennen allgemein und nicht ein einzelnes Gespräch", () => {
    const prompt = buildAgentSystemPrompt();
    expect(buildRecognitionPrompt()).toContain("beliebiges Verkaufsgespräch");
    expect(prompt).toContain("auch: AD Sync, ADSync, AD-Sync, Entra Connect, Hybrid Identity");
    expect(prompt).not.toMatch(/Fabian|455|Burgergemeinde|Message Center/);
  });
});
