import { cn } from "@/lib/cn";
import { resolveProductLogo } from "@/lib/data/produkt-logos";

export function ProductLogo({
  productId,
  className,
}: {
  productId: string;
  className?: string;
}) {
  const src = resolveProductLogo(productId);
  if (!src) return null;
  return (
    <img
      src={src}
      alt=""
      draggable={false}
      className={cn("size-8 object-contain", className)}
    />
  );
}
