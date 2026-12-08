import { cn } from "@/lib/cn";

export interface StepperStep {
  id: string;
  label: string;
}

export interface StepperProps {
  steps: StepperStep[];
  activeId: string;
  className?: string;
}

/** Horizontale Schrittleiste — aktiver Schritt mit violettem Unterstrich. */
export function Stepper({ steps, activeId, className }: StepperProps) {
  const activeIndex = steps.findIndex((step) => step.id === activeId);

  return (
    <ol
      className={cn("flex w-full items-stretch gap-2", className)}
      aria-label="Schritte"
    >
      {steps.map((step, index) => {
        const active = step.id === activeId;
        const done = index < activeIndex;

        return (
          <li
            key={step.id}
            className={cn(
              "flex min-w-0 flex-1 flex-col gap-2 border-b-2 pb-3",
              active ? "border-violet" : "border-line",
            )}
            aria-current={active ? "step" : undefined}
          >
            <div className="flex items-center gap-2">
              <span
                className={cn(
                  "inline-flex size-8 shrink-0 items-center justify-center rounded-full text-caption font-medium",
                  active || done
                    ? "bg-violet text-on-brand"
                    : "bg-surface-sunken text-ink-muted",
                )}
                aria-hidden
              >
                {index + 1}
              </span>
              <span
                className={cn(
                  "truncate text-body-sm",
                  active ? "font-medium text-ink" : "text-ink-muted",
                )}
              >
                {step.label}
              </span>
            </div>
          </li>
        );
      })}
    </ol>
  );
}
