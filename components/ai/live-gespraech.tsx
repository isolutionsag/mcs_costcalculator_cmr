import { useEffect, useRef, useState, type ReactNode } from "react";
import { SummaryPreview } from "@/components/kalkulation/summary-preview";
import { cn } from "@/lib/cn";
import { Button, SegmentedControl } from "@/components/ui";
import type { Calculation } from "@/lib/data/types";
import {
  openAudioStream,
  startOverlappingCapture,
  type AudioSource,
} from "@/lib/live/capture";
import { shouldAnalyze, showSellerQuestions } from "@/lib/live/schedule";
import { postTranscriptChunk } from "@/lib/live/transcribe-client";
import {
  formatTimestamp,
  renderTranscript,
  type TranscriptSegment,
} from "@/lib/live/transcript-text";

type Phase = "idle" | "recording" | "stopped";

function visibleError(err: unknown, fallback: string): string {
  const raw = err instanceof Error ? err.message : "";
  if (!raw || /key|token|secret|authorization|api-key/i.test(raw)) return fallback;
  return raw;
}

function downloadTranscript(text: string) {
  const blob = new Blob([text], { type: "text/plain;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = "live-gespraech.txt";
  link.click();
  URL.revokeObjectURL(url);
}

export function LiveGespraech({
  calculation,
  localDev,
  onBegin,
  onTranscript,
  onSave,
  onOpen,
  className,
  panel,
  title = "Live-Gespräch",
  saveLabel = "Kalkulation speichern",
  onPhase,
}: {
  calculation: Calculation | undefined;
  localDev: boolean;
  onBegin: () => Promise<void>;
  onTranscript: (
    text: string,
    info: { abschluss: boolean },
  ) => Promise<{ missing: string[] }>;
  onSave: () => Promise<void>;
  onOpen?: () => void;
  className?: string;
  /** Rechte Spalte. Ohne Angabe bleibt die Kalkulationsvorschau. */
  panel?: ReactNode;
  title?: string;
  saveLabel?: string;
  onPhase?: (phase: Phase) => void;
}) {
  const [source, setSource] = useState<AudioSource>("display");
  const [phase, setPhase] = useState<Phase>("idle");
  const [segments, setSegments] = useState<TranscriptSegment[]>([]);
  const [questions, setQuestions] = useState<string[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [noticeDismissed, setNoticeDismissed] = useState(false);
  const [skipped, setSkipped] = useState(0);
  const [busy, setBusy] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [elapsedMs, setElapsedMs] = useState(0);

  const captureRef = useRef<{ stop: () => Promise<void> } | null>(null);
  const queueRef = useRef(Promise.resolve());
  const segmentsRef = useRef<TranscriptSegment[]>([]);
  const sessionStartRef = useRef<number | null>(null);
  const accumulatedRef = useRef(0);
  const runningSinceRef = useRef<number | null>(null);
  const lastRunRef = useRef<number | null>(null);
  const sentCharsRef = useRef(0);
  const inFlightRef = useRef(false);
  const pendingRef = useRef(false);
  const pendingForceRef = useRef(false);
  const onPhaseRef = useRef(onPhase);
  const onTranscriptRef = useRef(onTranscript);
  const listRef = useRef<HTMLDivElement>(null);
  const considerRef = useRef<(force?: boolean) => Promise<void>>(async () => undefined);

  useEffect(() => {
    onTranscriptRef.current = onTranscript;
  }, [onTranscript]);

  useEffect(() => {
    onPhaseRef.current = onPhase;
  }, [onPhase]);

  useEffect(() => {
    onPhaseRef.current?.(phase);
  }, [phase]);

  useEffect(() => {
    considerRef.current = async (force = false) => {
    const text = renderTranscript(segmentsRef.current);
    const newChars = text.length - sentCharsRef.current;
    const now = Date.now();
    if (inFlightRef.current) {
      if (force || newChars > 0) {
        pendingRef.current = true;
        pendingForceRef.current = pendingForceRef.current || Boolean(force);
      }
      return;
    }
    if (
      !shouldAnalyze({
        nowMs: now,
        sessionStartMs: sessionStartRef.current ?? now,
        lastRunAtMs: lastRunRef.current,
        newChars,
        inFlight: false,
        force,
      })
    ) {
      return;
    }
    const previousSent = sentCharsRef.current;
    const previousRun = lastRunRef.current;
    inFlightRef.current = true;
    sentCharsRef.current = text.length;
    lastRunRef.current = now;
    setBusy(true);
    try {
      const proposal = await onTranscriptRef.current(text, { abschluss: force });
      setQuestions(proposal.missing);
      setError(null);
    } catch (err) {
      sentCharsRef.current = previousSent;
      lastRunRef.current = previousRun;
      setError(
        visibleError(err, "Die Kalkulation konnte nicht aktualisiert werden."),
      );
    } finally {
      inFlightRef.current = false;
      setBusy(false);
      if (pendingRef.current) {
        const again = pendingForceRef.current;
        pendingRef.current = false;
        pendingForceRef.current = false;
        await considerRef.current(again);
      }
    }
    };
  }, []);

  useEffect(() => {
    return () => {
      void captureRef.current?.stop();
    };
  }, []);

  useEffect(() => {
    if (phase !== "recording") return;
    const timer = window.setInterval(() => {
      const running =
        runningSinceRef.current != null ? Date.now() - runningSinceRef.current : 0;
      setElapsedMs(accumulatedRef.current + running);
    }, 500);
    return () => window.clearInterval(timer);
  }, [phase]);

  useEffect(() => {
    listRef.current?.scrollTo({ top: listRef.current.scrollHeight });
  }, [segments]);

  async function start() {
    if (!localDev || phase === "recording") return;
    setError(null);
    setNoticeDismissed(false);
    setSaved(false);
    try {
      await onBegin();
      const stream = await openAudioStream(source);
      if (sessionStartRef.current == null) sessionStartRef.current = Date.now();
      runningSinceRef.current = Date.now();
      setPhase("recording");
      captureRef.current = startOverlappingCapture(stream, (chunk) => {
        queueRef.current = queueRef.current.then(async () => {
          const result = await postTranscriptChunk(chunk.blob);
          if (!result.ok) {
            setSkipped((count) => count + 1);
            return;
          }
          const text = result.text.trim();
          if (!text) return;
          const segment: TranscriptSegment = {
            index: chunk.index,
            startMs: chunk.startMs,
            text,
          };
          segmentsRef.current = [...segmentsRef.current, segment];
          setSegments(segmentsRef.current);
          await considerRef.current(false);
        });
      });
    } catch (err) {
      runningSinceRef.current = null;
      setPhase(segmentsRef.current.length > 0 ? "stopped" : "idle");
      setError(visibleError(err, "Die Aufnahme konnte nicht starten."));
    }
  }

  async function stop() {
    const handle = captureRef.current;
    captureRef.current = null;
    if (runningSinceRef.current != null) {
      accumulatedRef.current += Date.now() - runningSinceRef.current;
      runningSinceRef.current = null;
      setElapsedMs(accumulatedRef.current);
    }
    setPhase("stopped");
    if (handle) await handle.stop();
    await queueRef.current;
    await considerRef.current(true);
  }

  async function save() {
    setSaving(true);
    setSaved(false);
    try {
      await onSave();
      setSaved(true);
      setError(null);
    } catch (err) {
      setError(visibleError(err, "Speichern fehlgeschlagen. Erneut versuchen."));
    } finally {
      setSaving(false);
    }
  }

  const transcript = renderTranscript(segments);
  const recording = phase === "recording";
  const questionsVisible = showSellerQuestions({
    elapsedMs,
    recording,
    questions,
  });
  const showNotice = recording || !noticeDismissed;

  return (
    <div className={cn("flex min-h-0 flex-col bg-surface", className ?? "h-[100dvh]")}>
      <header className="border-b border-line px-6 py-4">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-h2 text-ink">{title}</h1>
            <p className="text-body-sm text-ink-muted">
              {recording
                ? `Aufnahme läuft · ${formatTimestamp(elapsedMs)}${busy ? " · rechnet" : ""}`
                : phase === "stopped"
                  ? `Beendet · ${formatTimestamp(elapsedMs)}`
                  : "Bereit"}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <SegmentedControl
              ariaLabel="Tonquelle"
              disabled={recording || !localDev}
              value={source}
              onChange={setSource}
              options={[
                { value: "display", label: "Geteiltes Fenster" },
                { value: "microphone", label: "Mikrofon" },
              ]}
            />
            <Button
              type="button"
              disabled={!localDev || recording}
              onClick={() => void start()}
            >
              Start
            </Button>
            <Button
              type="button"
              variant="secondary"
              disabled={!recording}
              onClick={() => void stop()}
            >
              Stop
            </Button>
          </div>
        </div>

        {source === "display" && !recording ? (
          <p className="mt-3 text-body-sm text-ink-muted">
            Standard ist das geteilte Fenster, damit der Ton aus dem Teams-Call
            kommt. Im Teilen-Dialog den Tab-Ton einschalten.
          </p>
        ) : null}

        {showNotice ? (
          <div
            className="mt-4 flex items-start justify-between gap-3 border border-line bg-surface-muted px-4 py-3"
            role="status"
          >
            <p className="text-body text-ink">
              Es wird mitgeschrieben. Informiere alle Teilnehmenden darüber.
            </p>
            {recording ? null : (
              <button
                type="button"
                className="min-control shrink-0 text-body text-violet hover:underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet"
                onClick={() => setNoticeDismissed(true)}
              >
                Schliessen
              </button>
            )}
          </div>
        ) : null}

        {!localDev ? (
          <p className="mt-3 text-body-sm text-ink-muted">
            Die Transkription läuft nur in der lokalen Entwicklung. Für den
            Betrieb braucht es eine Azure Function oder einen freigegebenen
            Connector.
          </p>
        ) : null}

        {panel || !questionsVisible ? null : (
          <section
            className="mt-4 border border-line bg-surface-muted px-4 py-3"
            aria-live="polite"
          >
            <h2 className="text-body font-medium text-ink">Noch fragen</h2>
            <p className="text-body-sm text-ink-muted">
              Das sollte der Verkauf dem Kunden noch stellen.
            </p>
            <ul className="mt-2 list-disc pl-5 text-body text-ink">
              {questions.map((question) => (
                <li key={question}>{question}</li>
              ))}
            </ul>
          </section>
        )}

        {skipped > 0 ? (
          <p className="mt-3 text-body-sm text-ink-muted" role="status">
            {skipped === 1
              ? "Ein Tonstück wurde übersprungen."
              : `${skipped} Tonstücke wurden übersprungen.`}
          </p>
        ) : null}
        {error ? (
          <p className="mt-3 text-body-sm text-status-danger" role="alert">
            {error}
          </p>
        ) : null}

        {phase === "stopped" ? (
          <div className="mt-4 flex flex-wrap items-center gap-3">
            <Button
              type="button"
              variant="secondary"
              disabled={!transcript}
              onClick={() => downloadTranscript(transcript)}
            >
              Mitschrift herunterladen
            </Button>
            <Button
              type="button"
              disabled={!calculation || saving}
              onClick={() => void save()}
            >
              {saving ? "Speichern…" : saveLabel}
            </Button>
            {saved ? (
              <p className="text-body-sm text-ink-muted" role="status">
                Gespeichert
              </p>
            ) : null}
          </div>
        ) : null}
      </header>

      <div className="flex min-h-0 flex-1">
        <section className="flex h-full w-1/2 min-w-0 flex-col border-r border-line">
          <div className="border-b border-line px-6 py-3">
            <h2 className="text-body font-medium text-ink">Mitschrift</h2>
          </div>
          <div ref={listRef} className="flex-1 overflow-y-auto px-6 py-4">
            {segments.length === 0 ? (
              <p className="text-body text-ink-muted">
                Die Mitschrift erscheint hier.
              </p>
            ) : (
              <ol className="flex flex-col gap-4">
                {segments.map((segment) => (
                  <li key={`${segment.index}-${segment.startMs}`}>
                    <p className="text-caption text-ink-muted tabular-nums">
                      {formatTimestamp(segment.startMs)}
                    </p>
                    <p className="text-body text-ink">{segment.text}</p>
                  </li>
                ))}
              </ol>
            )}
          </div>
        </section>

        <section className="flex h-full w-1/2 min-w-0 flex-col overflow-hidden px-6 py-6">
          {panel ??
            (calculation ? (
              <SummaryPreview
                calculation={calculation}
                onOpenInFlow={phase === "stopped" ? onOpen : undefined}
              />
            ) : (
              <p className="text-body text-ink-muted">Noch kein Entwurf.</p>
            ))}
        </section>
      </div>
    </div>
  );
}
