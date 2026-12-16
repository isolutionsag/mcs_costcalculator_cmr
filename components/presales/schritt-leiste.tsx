import { cn } from "@/lib/cn";
import type { PresalesFall } from "@/lib/presales/fall";
import { PROZESS_SCHRITTE } from "@/lib/presales/prozess-schritte";
import { statusAnzeigen, statusLabel } from "@/lib/presales/schritt-stand";

export function SchrittLeiste({
  fall,
  activeId,
  onSelect,
}: {
  fall: PresalesFall;
  activeId: string;
  onSelect: (id: string) => void;
}) {
  return (
    <div className="overflow-x-auto pb-1">
      <ol className="flex w-max min-w-full gap-2" aria-label="Prozessschritte">
        {PROZESS_SCHRITTE.map((schritt) => {
          const status = statusAnzeigen(fall, schritt);
          const active = schritt.id === activeId;
          return (
            <li key={schritt.id} className="w-40 shrink-0">
              <button
                type="button"
                className={cn(
                  "flex h-full w-full flex-col items-start gap-1 border-b-2 pb-3 text-left focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet",
                  active ? "border-violet" : "border-line",
                )}
                aria-current={active ? "step" : undefined}
                onClick={() => onSelect(schritt.id)}
              >
                <span className="flex items-center gap-2">
                  <span
                    className={cn(
                      "inline-flex size-8 shrink-0 items-center justify-center rounded-full text-caption font-medium",
                      active || status === "erledigt"
                        ? "bg-violet text-on-brand"
                        : "bg-surface-sunken text-ink-muted",
                      status === "uebersprungen" && "line-through",
                    )}
                    aria-hidden
                  >
                    {schritt.nummer}
                  </span>
                  <span
                    className={cn(
                      "text-caption",
                      active ? "font-medium text-ink" : "text-ink-muted",
                    )}
                  >
                    {statusLabel(status)}
                  </span>
                </span>
                <span
                  className={cn(
                    "text-body-sm",
                    active ? "font-medium text-ink" : "text-ink-muted",
                    status === "uebersprungen" && "line-through",
                  )}
                >
                  {schritt.name}
                </span>
              </button>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
