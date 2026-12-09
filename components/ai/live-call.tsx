import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui";
import { cn } from "@/lib/cn";
import type { AgentProposal, AgentRequest } from "@/lib/agent/proposal";

type LiveView = {
  configured: boolean;
  signedIn: boolean;
  name: string | null;
  status: "idle" | "connecting" | "listening" | "stopped" | "error";
  meeting: string | null;
  error: string | null;
  latest: string | null;
  busy: boolean;
  segments: number;
};

const EMPTY: LiveView = {
  configured: true,
  signedIn: false,
  name: null,
  status: "idle",
  meeting: null,
  error: null,
  latest: null,
  busy: false,
  segments: 0,
};

const STATUSES = new Set<LiveView["status"]>([
  "idle",
  "connecting",
  "listening",
  "stopped",
  "error",
]);

function asText(value: unknown): string | null {
  if (typeof value === "string" && value.trim()) return value;
  if (value && typeof value === "object" && "message" in value) {
    const message = (value as { message?: unknown }).message;
    if (typeof message === "string" && message.trim()) return message;
  }
  return null;
}

/** Host-Antworten können Fehlerobjekte enthalten. Die Oberfläche rendert nur Text. */
export function liveViewFromPayload(payload: unknown): LiveView {
  const row =
    payload && typeof payload === "object"
      ? (payload as Record<string, unknown>)
      : {};
  const status = row.status;
  return {
    configured: row.configured === true,
    signedIn: row.signedIn === true,
    name: asText(row.name),
    status: STATUSES.has(status as LiveView["status"])
      ? (status as LiveView["status"])
      : "idle",
    meeting: asText(row.meeting),
    error: asText(row.error),
    latest: asText(row.latest),
    busy: row.busy === true,
    segments: typeof row.segments === "number" ? row.segments : 0,
  };
}

export function useLiveCall(
  onProposal: (proposal: AgentProposal) => Promise<void>,
  current: AgentRequest["current"] | null,
) {
  const [view, setView] = useState<LiveView>(EMPTY);
  const [loaded, setLoaded] = useState(false);
  const [loginError, setLoginError] = useState<string | null>(null);
  const onProposalRef = useRef(onProposal);
  const currentRef = useRef(current);
  onProposalRef.current = onProposal;
  currentRef.current = current;

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get("live") === "fehlgeschlagen") {
      setLoginError("Die Teams-Anmeldung ist fehlgeschlagen.");
      params.delete("live");
      const next = `${window.location.pathname}${params.size ? `?${params}` : ""}`;
      window.history.replaceState(null, "", next);
    }
  }, []);

  useEffect(() => {
    if (window.location.hostname !== "localhost") {
      setView({ ...EMPTY, configured: false });
      setLoaded(true);
      return;
    }
    let cancelled = false;
    void fetch("/api/live/session")
      .then(async (response) => {
        let payload: unknown = null;
        try {
          payload = await response.json();
        } catch {
          payload = null;
        }
        if (!response.ok) {
          throw new Error(
            asText(payload) ??
              asText(
                payload && typeof payload === "object"
                  ? (payload as { error?: unknown }).error
                  : null,
              ) ??
              "Die Live-Verbindung ist unterbrochen.",
          );
        }
        return liveViewFromPayload(payload);
      })
      .then((payload) => {
        if (!cancelled) {
          setView(payload);
          setLoaded(true);
        }
      })
      .catch((cause: unknown) => {
        if (!cancelled) {
          setLoaded(true);
          setView({
            ...EMPTY,
            configured: false,
            error:
              cause instanceof Error && cause.message
                ? cause.message
                : "Die Live-Verbindung ist unterbrochen.",
          });
        }
      });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!view.signedIn) return;
    const source = new EventSource("/api/live/events");
    const applyStatus = (raw: string) => {
      try {
        setView(liveViewFromPayload(JSON.parse(raw)));
      } catch {
        setView((prev) => ({
          ...prev,
          error: "Die Live-Verbindung ist unterbrochen.",
        }));
      }
    };
    source.addEventListener("status", (event) => {
      applyStatus((event as MessageEvent<string>).data);
    });
    source.addEventListener("proposal", (event) => {
      try {
        const payload = JSON.parse((event as MessageEvent<string>).data) as {
          proposal: AgentProposal;
        };
        void onProposalRef.current(payload.proposal).catch(() => {
          setView((prev) => ({
            ...prev,
            error: "Die Kalkulation konnte nicht gespeichert werden.",
          }));
        });
      } catch {
        setView((prev) => ({
          ...prev,
          error: "Die Kalkulation konnte nicht gespeichert werden.",
        }));
      }
    });
    source.onerror = () => {
      if (source.readyState !== EventSource.CLOSED) return;
      setView((prev) =>
        prev.signedIn
          ? { ...prev, error: "Die Live-Verbindung ist unterbrochen." }
          : prev,
      );
    };
    return () => source.close();
  }, [view.signedIn]);

  const currentKey = JSON.stringify(current ?? null);
  useEffect(() => {
    if (view.status !== "listening" || !currentRef.current) return;
    void fetch("/api/live/state", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ current: currentRef.current }),
    });
  }, [currentKey, view.status]);

  async function start() {
    setLoginError(null);
    const response = await fetch("/api/live/start", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ current: currentRef.current ?? { lines: [] } }),
    });
    const payload = (await response.json()) as LiveView & { message?: string };
    if (!response.ok) {
      setView((prev) => ({
        ...prev,
        error: payload.message ?? "Das Meeting konnte nicht übernommen werden.",
      }));
      return;
    }
    setView({ ...EMPTY, ...payload });
  }

  async function stop() {
    const response = await fetch("/api/live/stop", { method: "POST" });
    const payload = (await response.json()) as LiveView;
    setView({ ...EMPTY, ...payload });
  }

  return { view, loaded, loginError, start, stop };
}

export function LiveCallBar({
  view,
  loaded,
  loginError,
  onStart,
  onStop,
  className,
}: {
  view: LiveView;
  loaded: boolean;
  loginError: string | null;
  onStart: () => void;
  onStop: () => void;
  className?: string;
}) {
  if (!loaded) return null;
  const problem =
    loginError ?? (typeof view.error === "string" ? view.error : null);
  const meeting = typeof view.meeting === "string" ? view.meeting : null;
  const latest = typeof view.latest === "string" ? view.latest : null;
  return (
    <div className={cn("w-full max-w-xl text-left", className)}>
      {!view.configured ? (
        <p className="text-body-sm text-ink-muted">
          Die Teams-Anmeldung ist auf dem Server noch nicht eingerichtet.
        </p>
      ) : null}
      {view.configured && !view.signedIn ? (
        <Button asChild variant="secondary">
          <a href="/api/live/login">Mit Teams anmelden</a>
        </Button>
      ) : null}
      {view.signedIn && view.status !== "listening" && view.status !== "connecting" ? (
        <Button type="button" variant="secondary" onClick={onStart}>
          Call übernehmen
        </Button>
      ) : null}
      {view.status === "connecting" ? (
        <p className="text-body text-ink-muted">Verbinde mit dem Meeting…</p>
      ) : null}
      {view.status === "listening" ? (
        <div className="flex flex-wrap items-center gap-3">
          <p className="text-body text-ink">
            Hört zu{meeting ? ` · ${meeting}` : ""}
            {view.busy ? " · rechnet" : ""}
          </p>
          <Button type="button" variant="ghost" onClick={onStop}>
            Beenden
          </Button>
        </div>
      ) : null}
      {latest ? (
        <p className="mt-2 text-body-sm text-ink-muted">{latest}</p>
      ) : null}
      {problem ? <p className="mt-2 text-body-sm text-status-danger">{problem}</p> : null}
    </div>
  );
}
