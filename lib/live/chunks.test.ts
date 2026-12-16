import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { CHUNK_MS, OVERLAP_MS, chunkWindows, strideMs } from "./chunks";

describe("chunkWindows", () => {
  it("schneidet 15-Sekunden-Stücke mit 2 Sekunden Überlappung", () => {
    expect(CHUNK_MS).toBe(15_000);
    expect(OVERLAP_MS).toBe(2_000);
    expect(strideMs()).toBe(13_000);

    const windows = chunkWindows(41_000);
    expect(windows).toEqual([
      { index: 0, startMs: 0, endMs: 15_000 },
      { index: 1, startMs: 13_000, endMs: 28_000 },
      { index: 2, startMs: 26_000, endMs: 41_000 },
    ]);
    for (let i = 1; i < windows.length; i += 1) {
      expect(windows[i - 1].endMs - windows[i].startMs).toBe(OVERLAP_MS);
      expect(windows[i].endMs - windows[i].startMs).toBe(CHUNK_MS);
    }
  });

  it("liefert nichts, bevor das erste Stück voll ist", () => {
    expect(chunkWindows(14_999)).toEqual([]);
    expect(chunkWindows(15_000)).toEqual([
      { index: 0, startMs: 0, endMs: 15_000 },
    ]);
  });

  it("hält über eine Minute den gleichen Abstand", () => {
    const windows = chunkWindows(60_000);
    expect(windows.map((window) => window.startMs)).toEqual([
      0, 13_000, 26_000, 39_000,
    ]);
    expect(windows.at(-1)?.endMs).toBe(54_000);
  });

  it("die Aufnahme verwendet diese Fenster und webm/opus", () => {
    const source = readFileSync(new URL("./capture.ts", import.meta.url), "utf8");
    expect(source).toContain("CHUNK_MS");
    expect(source).toContain("strideMs");
    expect(source).toContain('audio/webm;codecs=opus');
    expect(source).toContain("audio: true");
    expect(source).toContain("getDisplayMedia");
    expect(source).toContain("getUserMedia");
  });
});
