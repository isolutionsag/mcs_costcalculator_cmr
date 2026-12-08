import { cn } from "@/lib/cn";
import { formatChf } from "@/lib/format";

export interface PriceDisplayProps {
  amount: number;
  /** Normalpreis ohne Rabatt — wird durchgestrichen, wenn höher als amount. */
  originalAmount?: number;
  className?: string;
  align?: "left" | "right";
}

export function PriceDisplay({
  amount,
  originalAmount,
  className,
  align = "right",
}: PriceDisplayProps) {
  const showStrike =
    originalAmount != null && originalAmount > amount + 0.0001;

  return (
    <span
      className={cn(
        "inline-flex flex-col tabular-nums",
        align === "right" ? "items-end text-right" : "items-start text-left",
        className,
      )}
    >
      <span className="text-figure text-ink">{formatChf(amount)}</span>
      {showStrike ? (
        <span className="text-caption text-ink-muted line-through">
          {formatChf(originalAmount)}
        </span>
      ) : null}
    </span>
  );
}
