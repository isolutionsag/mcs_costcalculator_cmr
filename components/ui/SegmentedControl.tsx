"use client";

import {
  useCallback,
  useId,
  useRef,
  type CSSProperties,
  type KeyboardEvent,
} from "react";
import { cn } from "@/lib/cn";

export interface SegmentedControlOption<T extends string = string> {
  value: T;
  label: string;
  disabled?: boolean;
}

export type SegmentedControlSize = "md" | "sm";

export interface SegmentedControlProps<T extends string = string> {
  options:
    | [SegmentedControlOption<T>, SegmentedControlOption<T>]
    | [
        SegmentedControlOption<T>,
        SegmentedControlOption<T>,
        SegmentedControlOption<T>,
      ]
    | [
        SegmentedControlOption<T>,
        SegmentedControlOption<T>,
        SegmentedControlOption<T>,
        SegmentedControlOption<T>,
      ];
  value: T;
  onChange: (value: T) => void;
  ariaLabel: string;
  className?: string;
  disabled?: boolean;
  /** `md` für Ja/Nein und Auswahlen in «Enthalten»; `sm` für Incident unter dem Schalter. */
  size?: SegmentedControlSize;
}

function enabledIndices<T extends string>(
  options: SegmentedControlOption<T>[],
  groupDisabled?: boolean,
): number[] {
  if (groupDisabled) return [];
  return options
    .map((option, index) => (option.disabled ? -1 : index))
    .filter((index) => index >= 0);
}

/**
 * Einheitlicher Zwei- bis Vier-Optionen-Schalter (radiogroup).
 * Nur Design-System-Tokens — keine festen Farben, Radien oder Schatten.
 */
export function SegmentedControl<T extends string>({
  options,
  value,
  onChange,
  ariaLabel,
  className,
  disabled,
  size = "md",
}: SegmentedControlProps<T>) {
  const labelId = useId();
  const buttonRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const selectedIndex = Math.max(
    0,
    options.findIndex((option) => option.value === value),
  );
  const count = options.length;

  const focusIndex = useCallback((index: number) => {
    buttonRefs.current[index]?.focus();
  }, []);

  const selectIndex = useCallback(
    (index: number) => {
      const option = options[index];
      if (!option || disabled || option.disabled) return;
      if (option.value !== value) onChange(option.value);
      focusIndex(index);
    },
    [disabled, focusIndex, onChange, options, value],
  );

  const move = useCallback(
    (direction: 1 | -1) => {
      const enabled = enabledIndices(options, disabled);
      if (enabled.length === 0) return;
      const currentPos = enabled.indexOf(selectedIndex);
      const start = currentPos >= 0 ? currentPos : 0;
      const next =
        enabled[(start + direction + enabled.length) % enabled.length]!;
      selectIndex(next);
    },
    [disabled, options, selectIndex, selectedIndex],
  );

  function onKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    if (disabled) return;
    switch (event.key) {
      case "ArrowRight":
      case "ArrowDown":
        event.preventDefault();
        move(1);
        break;
      case "ArrowLeft":
      case "ArrowUp":
        event.preventDefault();
        move(-1);
        break;
      case "Home": {
        event.preventDefault();
        const first = enabledIndices(options, disabled)[0];
        if (first != null) selectIndex(first);
        break;
      }
      case "End": {
        event.preventDefault();
        const enabled = enabledIndices(options, disabled);
        const last = enabled[enabled.length - 1];
        if (last != null) selectIndex(last);
        break;
      }
      default:
        break;
    }
  }

  return (
    <div
      role="radiogroup"
      aria-labelledby={labelId}
      aria-disabled={disabled || undefined}
      data-size={size}
      onKeyDown={onKeyDown}
      className={cn(
        "segmented-control relative inline-grid max-w-full bg-surface-muted",
        "rounded-md",
        size === "sm" ? "min-control-sm" : "min-control",
        disabled && "cursor-not-allowed opacity-50",
        className,
      )}
      style={
        {
          gridTemplateColumns: `repeat(${count}, minmax(0, 1fr))`,
          "--segmented-count": String(count),
        } as CSSProperties
      }
    >
      <span id={labelId} className="sr-only">
        {ariaLabel}
      </span>
      <span
        aria-hidden
        className={cn(
          "segmented-thumb pointer-events-none absolute z-0 rounded-sm bg-surface shadow-segment",
          disabled && "opacity-70",
        )}
        style={{
          transform: `translateX(calc(${selectedIndex} * 100%))`,
        }}
      />
      {options.map((option, index) => {
        const active = option.value === value;
        const isDisabled = Boolean(disabled || option.disabled);
        const tabStop =
          !disabled &&
          (active ||
            (options.every((o) => o.value !== value) &&
              index === enabledIndices(options, disabled)[0]));

        return (
          <button
            key={option.value}
            ref={(node) => {
              buttonRefs.current[index] = node;
            }}
            type="button"
            role="radio"
            aria-checked={active}
            aria-disabled={isDisabled || undefined}
            disabled={isDisabled}
            tabIndex={tabStop ? 0 : -1}
            onClick={() => selectIndex(index)}
            className={cn(
              "relative z-10 flex h-full items-center justify-center whitespace-nowrap px-3 text-center font-medium",
              size === "sm" ? "text-caption" : "text-body-sm",
              "transition-colors duration-[var(--segmented-motion)] motion-reduce:transition-none",
              "focus-visible:z-20",
              isDisabled && "cursor-not-allowed",
              active ? "text-ink" : "text-ink-muted",
            )}
          >
            {option.label}
          </button>
        );
      })}
    </div>
  );
}
