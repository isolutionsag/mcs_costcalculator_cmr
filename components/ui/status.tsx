import { cn } from "@/lib/cn";

export type StatusVariant = "entwurf" | "in-pruefung" | "fertig" | "fehler";

const config: Record<
  StatusVariant,
  { label: string; colorClass: string }
> = {
  entwurf: { label: "Entwurf", colorClass: "bg-status-info" },
  "in-pruefung": { label: "In Prüfung", colorClass: "bg-status-warn" },
  fertig: { label: "Fertig", colorClass: "bg-status-ok" },
  fehler: { label: "Fehler", colorClass: "bg-status-danger" },
};

export interface StatusProps {
  variant: StatusVariant;
  className?: string;
}

export function Status({ variant, className }: StatusProps) {
  const known = config[variant];
  const label = known?.label ?? variant;
  const colorClass = known?.colorClass ?? "bg-ink-muted";

  return (
    <span
      className={cn(
        "inline-flex items-center gap-2 text-body-sm text-ink",
        className,
      )}
    >
      <span
        className={cn("size-2.5 shrink-0 rounded-full", colorClass)}
        aria-hidden
      />
      <span>{label}</span>
    </span>
  );
}
