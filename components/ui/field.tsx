"use client";

import * as Select from "@radix-ui/react-select";
import { ChevronDown, Search } from "lucide-react";
import { cn } from "@/lib/cn";
import { ICON_STROKE } from "@/lib/icons";
import type { InputHTMLAttributes, ReactNode, SelectHTMLAttributes } from "react";

const controlBase =
  "w-full min-control rounded-sm border border-line-strong bg-surface px-3 text-body text-ink placeholder:text-ink-muted transition-colors hover:bg-surface-muted disabled:cursor-not-allowed disabled:bg-surface-sunken disabled:text-ink-muted focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet";

const controlError = "border-status-danger";

export interface FieldShellProps {
  id: string;
  label: string;
  hint?: string;
  error?: string;
  children: ReactNode;
  className?: string;
}

export function FieldShell({
  id,
  label,
  hint,
  error,
  children,
  className,
}: FieldShellProps) {
  const hintId = hint ? `${id}-hint` : undefined;
  const errorId = error ? `${id}-error` : undefined;

  return (
    <div className={cn("flex flex-col gap-1", className)}>
      <label htmlFor={id} className="text-body-sm font-medium text-ink">
        {label}
      </label>
      {children}
      {hint && !error ? (
        <p id={hintId} className="text-caption text-ink-muted">
          {hint}
        </p>
      ) : null}
      {error ? (
        <p id={errorId} className="text-caption text-status-danger" role="alert">
          {error}
        </p>
      ) : null}
    </div>
  );
}

export interface TextFieldProps
  extends Omit<InputHTMLAttributes<HTMLInputElement>, "id" | "type"> {
  id: string;
  label: string;
  hint?: string;
  error?: string;
  type?: "text" | "email" | "password" | "url" | "tel";
}

export function TextField({
  id,
  label,
  hint,
  error,
  className,
  type = "text",
  ...props
}: TextFieldProps) {
  return (
    <FieldShell id={id} label={label} hint={hint} error={error}>
      <input
        id={id}
        type={type}
        aria-invalid={Boolean(error) || undefined}
        aria-describedby={
          error ? `${id}-error` : hint ? `${id}-hint` : undefined
        }
        className={cn(controlBase, error && controlError, className)}
        {...props}
      />
    </FieldShell>
  );
}

export interface NumberFieldProps
  extends Omit<InputHTMLAttributes<HTMLInputElement>, "id" | "type"> {
  id: string;
  label: string;
  hint?: string;
  error?: string;
}

export function NumberField({
  id,
  label,
  hint,
  error,
  className,
  ...props
}: NumberFieldProps) {
  return (
    <FieldShell id={id} label={label} hint={hint} error={error}>
      <input
        id={id}
        type="number"
        inputMode="decimal"
        aria-invalid={Boolean(error) || undefined}
        aria-describedby={
          error ? `${id}-error` : hint ? `${id}-hint` : undefined
        }
        className={cn(
          controlBase,
          "tabular-nums text-right",
          error && controlError,
          className,
        )}
        {...props}
      />
    </FieldShell>
  );
}

export interface SearchFieldProps
  extends Omit<InputHTMLAttributes<HTMLInputElement>, "id" | "type"> {
  id: string;
  label: string;
  hint?: string;
  error?: string;
}

export function SearchField({
  id,
  label,
  hint,
  error,
  className,
  ...props
}: SearchFieldProps) {
  return (
    <FieldShell id={id} label={label} hint={hint} error={error}>
      <div className="relative">
        <Search
          className="pointer-events-none absolute top-1/2 left-3 size-5 -translate-y-1/2 text-ink-muted"
          strokeWidth={ICON_STROKE}
          aria-hidden
        />
        <input
          id={id}
          type="search"
          aria-invalid={Boolean(error) || undefined}
          aria-describedby={
            error ? `${id}-error` : hint ? `${id}-hint` : undefined
          }
          className={cn(
            controlBase,
            "pl-10",
            error && controlError,
            className,
          )}
          {...props}
        />
      </div>
    </FieldShell>
  );
}

export interface SelectOption {
  value: string;
  label: string;
  disabled?: boolean;
}

export interface SelectFieldProps {
  id: string;
  label: string;
  hint?: string;
  error?: string;
  placeholder?: string;
  options: SelectOption[];
  value?: string;
  defaultValue?: string;
  onValueChange?: (value: string) => void;
  disabled?: boolean;
  name?: string;
  className?: string;
}

export function SelectField({
  id,
  label,
  hint,
  error,
  placeholder = "Auswählen",
  options,
  value,
  defaultValue,
  onValueChange,
  disabled,
  name,
  className,
}: SelectFieldProps) {
  return (
    <FieldShell id={id} label={label} hint={hint} error={error} className={className}>
      <Select.Root
        value={value}
        defaultValue={defaultValue}
        onValueChange={onValueChange}
        disabled={disabled}
        name={name}
      >
        <Select.Trigger
          id={id}
          aria-invalid={Boolean(error) || undefined}
          aria-describedby={
            error ? `${id}-error` : hint ? `${id}-hint` : undefined
          }
          className={cn(
            controlBase,
            "inline-flex items-center justify-between gap-2 text-left",
            error && controlError,
          )}
        >
          <Select.Value placeholder={placeholder} />
          <Select.Icon>
            <ChevronDown className="size-5 text-ink-muted" strokeWidth={ICON_STROKE} />
          </Select.Icon>
        </Select.Trigger>
        <Select.Portal>
          <Select.Content
            position="popper"
            sideOffset={4}
            className="z-50 max-h-72 min-w-[var(--radix-select-trigger-width)] overflow-hidden rounded-md border border-line bg-surface shadow-pop"
          >
            <Select.Viewport className="p-1">
              {options.map((option) => (
                <Select.Item
                  key={option.value}
                  value={option.value}
                  disabled={option.disabled}
                  className="flex min-control cursor-pointer items-center rounded-sm px-3 text-body text-ink outline-none data-[highlighted]:bg-surface-muted data-[disabled]:cursor-not-allowed data-[disabled]:opacity-50"
                >
                  <Select.ItemText>{option.label}</Select.ItemText>
                </Select.Item>
              ))}
            </Select.Viewport>
          </Select.Content>
        </Select.Portal>
      </Select.Root>
    </FieldShell>
  );
}

/** Native select fallback typing helper (unused in UI, kept for forms). */
export type NativeSelectProps = SelectHTMLAttributes<HTMLSelectElement>;
