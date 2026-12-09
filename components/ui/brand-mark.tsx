import { cn } from "@/lib/cn";

export interface BrandMarkProps {
  size?: "sm" | "lg";
  className?: string;
}

/** Bildmarke der App. */
export function BrandMark({ size = "lg", className }: BrandMarkProps) {
  return (
    <img
      src="/brand/cca-app-icon.png"
      alt=""
      className={cn(
        "inline-block object-contain",
        size === "lg" ? "size-24" : "size-11",
        className,
      )}
    />
  );
}
