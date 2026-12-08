"use client";

import { cn } from "@/lib/cn";

export interface PagerProps {
  /** Aktuelle Seite (1-basiert), nur Anzeige. */
  page?: number;
  canGoBack: boolean;
  canGoForward: boolean;
  onBack?: () => void;
  onForward?: () => void;
  /** Alternative: «Weitere laden» statt Vor. */
  mode?: "prev-next" | "load-more";
  className?: string;
  loading?: boolean;
}

/**
 * Pager mit Seitenmarken (Dataverse: skipToken, kein Offset).
 * Vor/Zurück oder «Weitere laden».
 */
export function Pager({
  page,
  canGoBack,
  canGoForward,
  onBack,
  onForward,
  mode = "prev-next",
  className,
  loading,
}: PagerProps) {
  if (!canGoBack && !canGoForward) return null;

  const linkClass =
    "min-control text-violet hover:underline disabled:cursor-not-allowed disabled:text-ink-muted disabled:no-underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet";

  return (
    <nav
      className={cn("flex items-center gap-4 text-body", className)}
      aria-label="Seiten"
    >
      {mode === "prev-next" ? (
        <>
          <button
            type="button"
            className={linkClass}
            disabled={!canGoBack || loading}
            onClick={onBack}
          >
            Zurück
          </button>
          {page != null ? (
            <p className="text-ink-muted" aria-live="polite">
              Seite {page}
            </p>
          ) : null}
          <button
            type="button"
            className={linkClass}
            disabled={!canGoForward || loading}
            onClick={onForward}
          >
            Weiter
          </button>
        </>
      ) : (
        <button
          type="button"
          className={linkClass}
          disabled={!canGoForward || loading}
          onClick={onForward}
        >
          {loading ? "Laden…" : "Weitere laden"}
        </button>
      )}
    </nav>
  );
}
