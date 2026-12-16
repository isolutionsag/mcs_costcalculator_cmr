"use client";

import { ArrowUp, Paperclip, X } from "lucide-react";
import { useId, useRef, type ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/cn";
import { ICON_STROKE } from "@/lib/icons";

export interface ComposerProps {
  className?: string;
  placeholder?: string;
  value: string;
  onChange: (value: string) => void;
  onSubmit?: (value: string) => void;
  disabled?: boolean;
  rows?: number;
  submitLabel?: string;
  showAttach?: boolean;
  attachedFileName?: string | null;
  onAttachTranscript?: (file: File) => void;
  onRemoveAttachment?: () => void;
  /** Zusätzliche Aktion links, neben «Transkript anhängen». */
  actions?: ReactNode;
}

/** Chat-Eingabefeld — erlaubt Rahmen + shadow-pop. */
export function Composer({
  className,
  placeholder = "Beschreibe die gewünschte Kalkulation…",
  value,
  onChange,
  onSubmit,
  disabled,
  rows = 3,
  submitLabel = "Erstellen",
  showAttach = true,
  attachedFileName,
  onAttachTranscript,
  onRemoveAttachment,
  actions,
}: ComposerProps) {
  const canSubmit =
    !disabled && (value.trim().length > 0 || Boolean(attachedFileName));
  const id = useId();
  const fileRef = useRef<HTMLInputElement>(null);

  return (
    <form
      className={cn(
        "flex flex-col gap-3 rounded-lg border border-line bg-surface p-4 shadow-pop",
        className,
      )}
      onSubmit={(event) => {
        event.preventDefault();
        if (!canSubmit) return;
        onSubmit?.(value);
      }}
    >
      {attachedFileName ? (
        <div className="flex items-center justify-between gap-3 border-b border-line pb-3">
          <p className="truncate text-body-sm text-ink">{attachedFileName}</p>
          <Button
            type="button"
            variant="ghost"
            iconLeft={<X strokeWidth={ICON_STROKE} />}
            onClick={onRemoveAttachment}
            aria-label="Anhang entfernen"
          >
            Entfernen
          </Button>
        </div>
      ) : null}

      <label htmlFor={id} className="sr-only">
        Nachricht
      </label>
      <textarea
        id={id}
        rows={rows}
        value={value}
        disabled={disabled}
        placeholder={placeholder}
        onChange={(event) => onChange(event.target.value)}
        onKeyDown={(event) => {
          if (event.key === "Enter" && !event.shiftKey) {
            event.preventDefault();
            if (!canSubmit) return;
            onSubmit?.(value);
          }
        }}
        className="w-full resize-none border-0 bg-transparent p-0 text-body text-ink placeholder:text-ink-muted focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet disabled:cursor-not-allowed disabled:opacity-50"
      />
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          {showAttach ? (
            <>
              <input
                ref={fileRef}
                type="file"
                accept=".txt,.docx,.vtt,text/plain,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
                className="sr-only"
                onChange={(event) => {
                  const file = event.target.files?.[0];
                  if (file) onAttachTranscript?.(file);
                  event.target.value = "";
                }}
              />
              <Button
                type="button"
                variant="ghost"
                disabled={disabled}
                iconLeft={<Paperclip strokeWidth={ICON_STROKE} />}
                onClick={() => fileRef.current?.click()}
              >
                Transkript anhängen
              </Button>
            </>
          ) : null}
          {actions}
        </div>
        <Button
          type="submit"
          variant="primary"
          disabled={!canSubmit}
          iconRight={<ArrowUp strokeWidth={ICON_STROKE} />}
        >
          {submitLabel}
        </Button>
      </div>
    </form>
  );
}
