/** Nicht bei jedem Stück, höchstens alle 30 Sekunden oder bei genug neuem Text. */
export const ANALYSIS_INTERVAL_MS = 30_000;
export const ANALYSIS_MIN_CHARS = 240;

/** Offene Fragen erscheinen gegen Ende, nicht zu Beginn. */
export const END_PHASE_MS = 8 * 60 * 1000;

export function shouldAnalyze(input: {
  nowMs: number;
  sessionStartMs: number;
  lastRunAtMs: number | null;
  newChars: number;
  inFlight: boolean;
  force?: boolean;
  minIntervalMs?: number;
  minChars?: number;
}): boolean {
  if (input.newChars <= 0 || input.inFlight) return false;
  if (input.force) return true;
  const minChars = input.minChars ?? ANALYSIS_MIN_CHARS;
  if (input.newChars >= minChars) return true;
  const since = input.lastRunAtMs ?? input.sessionStartMs;
  const minInterval = input.minIntervalMs ?? ANALYSIS_INTERVAL_MS;
  return input.nowMs - since >= minInterval;
}

export function showSellerQuestions(input: {
  elapsedMs: number;
  recording: boolean;
  questions: readonly string[];
  endPhaseMs?: number;
}): boolean {
  if (input.questions.length === 0) return false;
  if (!input.recording) return true;
  return input.elapsedMs >= (input.endPhaseMs ?? END_PHASE_MS);
}
