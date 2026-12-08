"use client";

import { cn } from "@/lib/cn";
import type { InputHTMLAttributes } from "react";

const controlBase =
  "min-control w-full rounded-sm border border-line-strong bg-surface px-3 text-body text-ink tabular-nums transition-colors hover:bg-surface-muted disabled:cursor-not-allowed disabled:bg-surface-sunken disabled:text-ink-muted focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet";

export interface NumberInputProps
  extends Omit<InputHTMLAttributes<HTMLInputElement>, "type"> {
  invalid?: boolean;
}

/** Kompakte Zahleingabe für Tabellenzeilen (mit aria-label setzen). */
export function NumberInput({
  className,
  invalid,
  ...props
}: NumberInputProps) {
  return (
    <input
      type="number"
      inputMode="decimal"
      aria-invalid={invalid || undefined}
      className={cn(controlBase, "text-right", className)}
      {...props}
    />
  );
}
