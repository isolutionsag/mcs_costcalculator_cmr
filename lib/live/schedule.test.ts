import { describe, expect, it } from "vitest";
import {
  ANALYSIS_INTERVAL_MS,
  ANALYSIS_MIN_CHARS,
  END_PHASE_MS,
  shouldAnalyze,
  showSellerQuestions,
} from "./schedule";

const start = 1_000_000;

describe("shouldAnalyze", () => {
  it("läuft nicht bei jedem Stück, sondern nach Zeit oder genug Text", () => {
    expect(
      shouldAnalyze({
        nowMs: start + 15_000,
        sessionStartMs: start,
        lastRunAtMs: null,
        newChars: 80,
        inFlight: false,
      }),
    ).toBe(false);
    expect(
      shouldAnalyze({
        nowMs: start + ANALYSIS_INTERVAL_MS,
        sessionStartMs: start,
        lastRunAtMs: null,
        newChars: 80,
        inFlight: false,
      }),
    ).toBe(true);
    expect(
      shouldAnalyze({
        nowMs: start + 5_000,
        sessionStartMs: start,
        lastRunAtMs: null,
        newChars: ANALYSIS_MIN_CHARS,
        inFlight: false,
      }),
    ).toBe(true);
    expect(
      shouldAnalyze({
        nowMs: start + 60_000,
        sessionStartMs: start,
        lastRunAtMs: start + 50_000,
        newChars: 20,
        inFlight: false,
      }),
    ).toBe(false);
    expect(
      shouldAnalyze({
        nowMs: start,
        sessionStartMs: start,
        lastRunAtMs: null,
        newChars: 0,
        inFlight: false,
        force: true,
      }),
    ).toBe(false);
  });
});

describe("showSellerQuestions", () => {
  it("blendet offene Fragen erst gegen Ende ein", () => {
    const questions = ["Welche Backup-Variante?"];
    expect(
      showSellerQuestions({
        elapsedMs: 60_000,
        recording: true,
        questions,
      }),
    ).toBe(false);
    expect(
      showSellerQuestions({
        elapsedMs: END_PHASE_MS,
        recording: true,
        questions,
      }),
    ).toBe(true);
    expect(
      showSellerQuestions({
        elapsedMs: 10_000,
        recording: false,
        questions,
      }),
    ).toBe(true);
    expect(
      showSellerQuestions({
        elapsedMs: END_PHASE_MS,
        recording: false,
        questions: [],
      }),
    ).toBe(false);
  });
});
