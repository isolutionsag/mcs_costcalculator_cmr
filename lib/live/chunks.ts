/** Ein Stück dauert 15 Sekunden und teilt sich 2 Sekunden mit dem nächsten. */
export const CHUNK_MS = 15_000;
export const OVERLAP_MS = 2_000;

export type ChunkWindow = {
  index: number;
  startMs: number;
  endMs: number;
};

function timing(options?: { chunkMs?: number; overlapMs?: number }) {
  const chunkMs = options?.chunkMs ?? CHUNK_MS;
  const overlapMs = options?.overlapMs ?? OVERLAP_MS;
  if (chunkMs <= 0 || overlapMs < 0 || overlapMs >= chunkMs) {
    throw new Error("overlap_invalid");
  }
  return { chunkMs, overlapMs, strideMs: chunkMs - overlapMs };
}

/** Volle Fenster bis elapsedMs. Jedes volle Stück überlappt das vorige um overlapMs. */
export function chunkWindows(
  elapsedMs: number,
  options?: { chunkMs?: number; overlapMs?: number },
): ChunkWindow[] {
  const { chunkMs, strideMs } = timing(options);
  if (elapsedMs < chunkMs) return [];
  const windows: ChunkWindow[] = [];
  for (let index = 0; ; index += 1) {
    const startMs = index * strideMs;
    const endMs = startMs + chunkMs;
    if (endMs > elapsedMs) break;
    windows.push({ index, startMs, endMs });
  }
  return windows;
}

export function strideMs(options?: { chunkMs?: number; overlapMs?: number }): number {
  return timing(options).strideMs;
}
