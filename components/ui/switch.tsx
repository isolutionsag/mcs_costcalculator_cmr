"use client";

import * as SwitchPrimitive from "@radix-ui/react-switch";
import { cn } from "@/lib/cn";

export interface SwitchProps
  extends React.ComponentPropsWithoutRef<typeof SwitchPrimitive.Root> {
  label: string;
  description?: string;
}

export function Switch({
  label,
  description,
  className,
  id,
  ...props
}: SwitchProps) {
  const switchId = id ?? `switch-${label.replace(/\s+/g, "-").toLowerCase()}`;

  return (
    <div className={cn("flex items-start justify-between gap-4", className)}>
      <div className="min-w-0">
        <label htmlFor={switchId} className="text-body font-medium text-ink">
          {label}
        </label>
        {description ? (
          <p className="text-body-sm text-ink-muted">{description}</p>
        ) : null}
      </div>
      <SwitchPrimitive.Root
        id={switchId}
        className="peer inline-flex h-6 w-11 shrink-0 cursor-pointer items-center rounded-pill border border-line-strong bg-surface-sunken transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet data-[state=checked]:border-violet data-[state=checked]:bg-violet disabled:cursor-not-allowed disabled:opacity-50"
        {...props}
      >
        <SwitchPrimitive.Thumb className="pointer-events-none block size-5 translate-x-0.5 rounded-full bg-surface shadow-pop transition-transform data-[state=checked]:translate-x-[22px]" />
      </SwitchPrimitive.Root>
    </div>
  );
}
