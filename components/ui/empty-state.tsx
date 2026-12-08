import { cn } from "@/lib/cn";

export interface EmptyStateProps {
  title: string;
  description?: string;
  className?: string;
}

export function EmptyState({ title, description, className }: EmptyStateProps) {
  return (
    <div
      className={cn(
        "flex flex-col items-start gap-1 py-10 text-left",
        className,
      )}
      role="status"
    >
      <p className="text-h2 text-ink">{title}</p>
      {description ? (
        <p className="text-body text-ink-muted">{description}</p>
      ) : null}
    </div>
  );
}
