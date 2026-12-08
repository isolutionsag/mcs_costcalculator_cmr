import { cn } from "@/lib/cn";
import { formatChf } from "@/lib/format";
import type { HTMLAttributes, ReactNode } from "react";

export interface CardProps extends HTMLAttributes<HTMLElement> {
  icon?: ReactNode;
  name: string;
  description: string;
  price: number | null;
  /** Optionaler NPO-Preis (Lizenzen Profit/NPO). */
  priceNpo?: number | null;
  priceSuffix?: string;
}

/** Produktkachel — einzige Fläche mit Rahmen im Inhaltsbereich. */
export function Card({
  icon,
  name,
  description,
  price,
  priceNpo,
  priceSuffix = "/ Monat",
  className,
  ...props
}: CardProps) {
  const showNpo = priceNpo != null;

  return (
    <article
      className={cn(
        "flex h-full min-h-[11.5rem] flex-col gap-3 rounded-md border border-line bg-surface p-4",
        className,
      )}
      {...props}
    >
      <div className="flex size-10 shrink-0 items-center justify-center overflow-hidden rounded-sm bg-surface-muted text-ink [&_img]:max-h-8 [&_img]:max-w-8 [&_img]:object-contain [&_svg]:size-5">
        {icon}
      </div>
      <div className="flex min-h-0 flex-1 flex-col gap-1">
        <h3 className="line-clamp-3 text-h2 text-ink">{name}</h3>
        <p className="line-clamp-3 text-body-sm text-ink-muted">
          {description || "\u00a0"}
        </p>
      </div>
      {showNpo ? (
        <div className="mt-auto flex shrink-0 flex-col gap-1">
          <p className="text-figure text-ink tabular-nums">
            <span className="mr-1 text-caption font-medium text-ink-muted">
              Profit
            </span>
            {price == null ? "Preis offen" : formatChf(price)}
            {price != null ? (
              <span className="ml-1 text-caption font-medium text-ink-muted">
                {priceSuffix}
              </span>
            ) : null}
          </p>
          <p className="text-figure text-ink tabular-nums">
            <span className="mr-1 text-caption font-medium text-ink-muted">
              NPO
            </span>
            {formatChf(priceNpo)}
            <span className="ml-1 text-caption font-medium text-ink-muted">
              {priceSuffix}
            </span>
          </p>
        </div>
      ) : (
        <p className="mt-auto shrink-0 text-figure text-ink tabular-nums">
          {price == null ? "Preis offen" : formatChf(price)}
          {price != null ? (
            <span className="ml-1 text-caption font-medium text-ink-muted">
              {priceSuffix}
            </span>
          ) : null}
        </p>
      )}
    </article>
  );
}
