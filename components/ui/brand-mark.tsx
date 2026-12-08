import { cn } from "@/lib/cn";

export interface BrandMarkProps {
  size?: "sm" | "lg";
  className?: string;
}

/** Einfache Bildmarke MCS. */
export function BrandMark({ size = "lg", className }: BrandMarkProps) {
  return (
    <div
      className={cn(
        "inline-flex items-center justify-center rounded-md bg-brand text-on-brand",
        size === "lg" ? "size-14 text-h2" : "size-9 text-caption",
        className,
      )}
      aria-hidden
    >
      MCS
    </div>
  );
}
