import { describe, expect, it } from "vitest";
import { benchCases } from "./cases";
import { LOOSLI_TRANSCRIPT } from "./sources/loosli";
import { PETTER_TRANSCRIPT } from "./sources/petter";
import { TRANSCRIPT_CASE_COUNT, transcriptCases } from "./transcript-cases";

const longestCore = Math.max(
  ...benchCases.map(
    (item) => (item.input.instruction ?? item.input.transcript ?? "").length,
  ),
);

describe("Transkript-Fälle", () => {
  it("sind 150 und jeder Text ist ein Originalausschnitt, nicht kürzer als die Kernfälle", () => {
    expect(transcriptCases).toHaveLength(TRANSCRIPT_CASE_COUNT);
    const ids = new Set(transcriptCases.map((item) => item.id));
    expect(ids.size).toBe(TRANSCRIPT_CASE_COUNT);
    for (const item of transcriptCases) {
      const text = item.input.transcript ?? "";
      expect(text.length).toBeGreaterThan(longestCore);
      expect(
        PETTER_TRANSCRIPT.includes(text) || LOOSLI_TRANSCRIPT.includes(text),
      ).toBe(true);
      expect(item.expect.set).toBeDefined();
      expect(item.expect.absent).toBeDefined();
      expect(item.recognition.wantsAny).toBeDefined();
      expect(item.gold.wants).toBeDefined();
      expect(item.gold.userCount).toBe(item.expect.userCount);
      expect(item.gold.licenseMode).toBe(item.expect.licenseMode);
    }
  });

  it("enthält die harten Stellen aus beiden Gesprächen", () => {
    const users = transcriptCases.filter((item) => item.expect.userCount === 455);
    const npo = transcriptCases.filter((item) => item.expect.licenseMode === "npo");
    const sync = transcriptCases.filter((item) =>
      item.expect.set.some((line) => line.id === "monitoring-hybrid-identity-pro-tenant"),
    );
    const petter = transcriptCases.filter((item) => item.tags.includes("petter"));
    const loosli = transcriptCases.filter((item) => item.tags.includes("loosli"));
    expect(users.length).toBeGreaterThan(0);
    expect(npo.length).toBeGreaterThan(0);
    expect(sync.length).toBeGreaterThan(0);
    expect(petter.length).toBeGreaterThan(40);
    expect(loosli.length).toBeGreaterThan(40);
  });
});
