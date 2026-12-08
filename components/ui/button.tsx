"use client";

import { Slot } from "@radix-ui/react-slot";
import { cn } from "@/lib/cn";
import type { ButtonHTMLAttributes } from "react";

export type ButtonVariant = "primary" | "secondary" | "ghost";

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  asChild?: boolean;
  iconLeft?: React.ReactNode;
  iconRight?: React.ReactNode;
}

const variantClasses: Record<ButtonVariant, string> = {
  primary:
    "bg-brand text-on-brand hover:bg-ink/90 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet",
  secondary:
    "bg-surface text-ink border border-line-strong hover:bg-surface-muted focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet",
  ghost:
    "bg-transparent text-ink hover:bg-surface-sunken focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet",
};

export function Button({
  className,
  variant = "primary",
  asChild = false,
  iconLeft,
  iconRight,
  children,
  type = "button",
  disabled,
  ...props
}: ButtonProps) {
  const Comp = asChild ? Slot : "button";

  return (
    <Comp
      type={asChild ? undefined : type}
      disabled={disabled}
      className={cn(
        "inline-flex items-center justify-center gap-2 min-control rounded-sm px-4 text-body font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-50",
        variantClasses[variant],
        className,
      )}
      {...props}
    >
      {iconLeft ? (
        <span className="inline-flex shrink-0 [&_svg]:size-5" aria-hidden>
          {iconLeft}
        </span>
      ) : null}
      {children}
      {iconRight ? (
        <span className="inline-flex shrink-0 [&_svg]:size-5" aria-hidden>
          {iconRight}
        </span>
      ) : null}
    </Comp>
  );
}
