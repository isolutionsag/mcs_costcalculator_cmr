import type { LucideProps } from "lucide-react";
import { forwardRef } from "react";

/** Standard-Strichstärke für alle Lucide-Icons im MCS Design System. */
export const ICON_STROKE = 1.5;

type IconComponent = React.ForwardRefExoticComponent<
  Omit<LucideProps, "ref"> & React.RefAttributes<SVGSVGElement>
>;

export function withIconDefaults(Icon: IconComponent) {
  const Wrapped = forwardRef<SVGSVGElement, LucideProps>(function WrappedIcon(
    { strokeWidth = ICON_STROKE, size = 20, ...props },
    ref,
  ) {
    return <Icon ref={ref} size={size} strokeWidth={strokeWidth} {...props} />;
  });
  Wrapped.displayName = Icon.displayName ?? "Icon";
  return Wrapped;
}
