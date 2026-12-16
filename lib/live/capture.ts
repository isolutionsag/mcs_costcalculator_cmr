import { CHUNK_MS, strideMs } from "./chunks";

export type AudioSource = "display" | "microphone";

export const AUDIO_MIME = "audio/webm;codecs=opus";

export type CapturedChunk = {
  index: number;
  startMs: number;
  blob: Blob;
};

function mimeType(): string {
  if (typeof MediaRecorder === "undefined") return AUDIO_MIME;
  if (MediaRecorder.isTypeSupported(AUDIO_MIME)) return AUDIO_MIME;
  if (MediaRecorder.isTypeSupported("audio/webm")) return "audio/webm";
  return "";
}

/**
 * Ton aus dem Mikrofon oder aus einem geteilten Fenster.
 * Chromium verlangt bei getDisplayMedia eine Videospur; angezeigt wird sie nicht.
 */
export async function openAudioStream(source: AudioSource): Promise<MediaStream> {
  if (source === "microphone") {
    return navigator.mediaDevices.getUserMedia({ audio: true });
  }
  const stream = await navigator.mediaDevices.getDisplayMedia({
    video: true,
    audio: true,
  });
  if (stream.getAudioTracks().length === 0) {
    for (const track of stream.getTracks()) track.stop();
    throw new Error(
      "Das geteilte Fenster liefert keinen Ton. Im Teilen-Dialog den Tab-Ton einschalten.",
    );
  }
  return stream;
}

/**
 * Zwei versetzte MediaRecorder auf demselben Strom.
 * Jedes Stück ist eine eigene webm/opus-Datei von 15 Sekunden, überlappt um 2 Sekunden.
 */
export function startOverlappingCapture(
  stream: MediaStream,
  onChunk: (chunk: CapturedChunk) => void,
): { stop: () => Promise<void> } {
  const started = performance.now();
  const stride = strideMs();
  const mime = mimeType();
  const timers: number[] = [];
  const running = new Map<number, MediaRecorder>();
  let nextIndex = 0;
  let stopped = false;

  const arm = (index: number) => {
    if (stopped) return;
    const recorder = new MediaRecorder(
      stream,
      mime ? { mimeType: mime } : undefined,
    );
    const parts: Blob[] = [];
    recorder.ondataavailable = (event) => {
      if (event.data.size > 0) parts.push(event.data);
    };
    recorder.onstop = () => {
      running.delete(index);
      const blob = new Blob(parts, { type: recorder.mimeType || "audio/webm" });
      if (blob.size > 0) {
        onChunk({ index, startMs: index * stride, blob });
      }
    };
    recorder.start();
    running.set(index, recorder);
    const endAt = index * stride + CHUNK_MS;
    const delay = Math.max(0, endAt - (performance.now() - started));
    timers.push(
      window.setTimeout(() => {
        if (recorder.state !== "inactive") recorder.stop();
      }, delay),
    );
  };

  arm(0);
  const interval = window.setInterval(() => {
    nextIndex += 1;
    arm(nextIndex);
  }, stride);
  timers.push(interval);

  return {
    async stop() {
      stopped = true;
      window.clearInterval(interval);
      for (const timer of timers) window.clearTimeout(timer);
      const pending = [...running.values()].map(
        (recorder) =>
          new Promise<void>((resolve) => {
            if (recorder.state === "inactive") {
              resolve();
              return;
            }
            recorder.addEventListener("stop", () => resolve(), { once: true });
            recorder.stop();
          }),
      );
      await Promise.all(pending);
      for (const track of stream.getTracks()) track.stop();
    },
  };
}
