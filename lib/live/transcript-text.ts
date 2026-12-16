export type TranscriptSegment = {
  index: number;
  startMs: number;
  text: string;
};

export function formatTimestamp(ms: number): string {
  const total = Math.max(0, Math.floor(ms / 1000));
  const minutes = Math.floor(total / 60);
  const seconds = total % 60;
  return `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
}

/** Dieselbe Zeichenfolge für die laufende Analyse, den Download und einen späteren Upload. */
export function renderTranscript(segments: readonly TranscriptSegment[]): string {
  return segments
    .filter((segment) => segment.text.trim())
    .map(
      (segment) =>
        `[${formatTimestamp(segment.startMs)}] ${segment.text.trim()}`,
    )
    .join("\n");
}
