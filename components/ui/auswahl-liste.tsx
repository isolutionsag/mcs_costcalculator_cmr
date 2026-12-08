"use client";

import { Minus, Plus, Search } from "lucide-react";
import { useMemo, useState, type ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { cn } from "@/lib/cn";
import { formatChf } from "@/lib/format";
import { ICON_STROKE } from "@/lib/icons";

export interface AuswahlListeItem {
  id: string;
  name: string;
  description: string;
  logo?: ReactNode;
  price: number | null;
  selected?: boolean;
  /** true = nicht hinzufügbar (z. B. kein NPO-Preis). */
  disabled?: boolean;
  disabledReason?: string;
}

export interface AuswahlListeProps {
  items: AuswahlListeItem[];
  onToggle: (id: string) => void;
  className?: string;
  /** Integrierte Suche über Name und Beschreibung. */
  searchable?: boolean;
  searchPlaceholder?: string;
  emptyTitle?: string;
}

/** Kompakte Auswahlzeilen: Name · Preis · +/- */
export function AuswahlListe({
  items,
  onToggle,
  className,
  searchable = false,
  searchPlaceholder = "Suchen",
  emptyTitle = "Nichts gefunden",
}: AuswahlListeProps) {
  const [query, setQuery] = useState("");

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return items;
    return items.filter(
      (item) =>
        item.name.toLowerCase().includes(q) ||
        item.description.toLowerCase().includes(q),
    );
  }, [items, query]);

  return (
    <div className={cn("flex flex-col gap-3", className)}>
      {searchable ? (
        <div className="relative max-w-md">
          <label htmlFor="auswahl-suche" className="sr-only">
            Suche
          </label>
          <Search
            className="pointer-events-none absolute top-1/2 left-3 size-5 -translate-y-1/2 text-ink-muted"
            strokeWidth={ICON_STROKE}
            aria-hidden
          />
          <input
            id="auswahl-suche"
            type="search"
            value={query}
            placeholder={searchPlaceholder}
            onChange={(event) => setQuery(event.target.value)}
            className="min-control w-full rounded-sm border border-line-strong bg-surface py-2 pr-3 pl-10 text-body text-ink placeholder:text-ink-muted focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet"
          />
        </div>
      ) : null}

      {filtered.length === 0 ? (
        <EmptyState title={emptyTitle} />
      ) : (
        <ul className="divide-y divide-line" role="list">
          {filtered.map((item) => {
            const selected = Boolean(item.selected);
            const disabled = Boolean(item.disabled) && !selected;
            return (
              <li
                key={item.id}
                className={cn(
                  "flex min-h-control items-center gap-3 py-2.5",
                  disabled && "opacity-50",
                )}
              >
                {item.logo ? (
                  <span className="flex size-8 shrink-0 items-center justify-center overflow-hidden rounded-sm bg-surface-muted [&_img]:max-h-6 [&_img]:max-w-6 [&_img]:object-contain">
                    {item.logo}
                  </span>
                ) : null}
                <div className="min-w-0 flex-1">
                  <p className="truncate text-body text-ink">{item.name}</p>
                  {disabled && item.disabledReason ? (
                    <p className="truncate text-caption text-ink-muted">
                      {item.disabledReason}
                    </p>
                  ) : item.description ? (
                    <p className="truncate text-caption text-ink-muted">
                      {item.description}
                    </p>
                  ) : null}
                </div>
                <p className="shrink-0 text-body tabular-nums text-ink">
                  {item.price == null ? "—" : formatChf(item.price)}
                </p>
                <Button
                  type="button"
                  variant="ghost"
                  disabled={disabled}
                  className="min-control shrink-0 px-2"
                  aria-label={
                    selected
                      ? `${item.name} entfernen`
                      : `${item.name} hinzufügen`
                  }
                  aria-pressed={selected}
                  onClick={() => onToggle(item.id)}
                >
                  <span className="inline-flex [&_svg]:size-5" aria-hidden>
                    {selected ? (
                      <Minus strokeWidth={ICON_STROKE} />
                    ) : (
                      <Plus strokeWidth={ICON_STROKE} />
                    )}
                  </span>
                </Button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
