import { useEffect, useState } from "react";
import { SearchField } from "@/components/ui";
import { searchCustomers, type CrmCustomer } from "@/lib/data/repository";

export function KundenFeld({
  id,
  selected,
  onSelect,
  error,
}: {
  id: string;
  selected: CrmCustomer | null;
  onSelect: (customer: CrmCustomer | null) => void;
  error?: string;
}) {
  const [query, setQuery] = useState("");
  const [hits, setHits] = useState<CrmCustomer[]>([]);
  const [loading, setLoading] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const listId = `${id}-liste`;

  useEffect(() => {
    if (selected) return;
    let cancelled = false;
    const handle = window.setTimeout(() => {
      setLoading(true);
      void searchCustomers(query)
        .then((rows) => {
          if (cancelled) return;
          setHits(rows);
          setLoadError(null);
        })
        .catch((cause: unknown) => {
          if (cancelled) return;
          setHits([]);
          setLoadError(cause instanceof Error ? cause.message : "Die Konten konnten nicht gelesen werden.");
        })
        .finally(() => {
          if (!cancelled) setLoading(false);
        });
    }, 200);
    return () => {
      cancelled = true;
      window.clearTimeout(handle);
    };
  }, [query, selected]);

  if (selected) {
    return (
      <div className="flex flex-col gap-1">
        <span className="text-body-sm font-medium text-ink">Kunde</span>
        <div className="flex min-control items-center justify-between gap-3 rounded-sm border border-line-strong bg-surface px-3">
          <span className="truncate text-body text-ink">{selected.name}</span>
          <button
            type="button"
            className="shrink-0 text-body-sm text-ink-muted underline-offset-2 hover:text-ink hover:underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet"
            onClick={() => {
              setQuery("");
              onSelect(null);
            }}
          >
            Ändern
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-2">
      <SearchField
        id={id}
        label="Kunde"
        placeholder="Name suchen"
        value={query}
        onChange={(event) => setQuery(event.target.value)}
        error={error}
        role="combobox"
        aria-expanded="true"
        aria-controls={listId}
        aria-autocomplete="list"
        autoComplete="off"
      />
      {loading ? <p className="text-caption text-ink-muted">Konten werden geladen…</p> : null}
      {loadError ? (
        <p className="text-caption text-status-danger" role="alert">
          {loadError}
        </p>
      ) : null}
      <ul
        id={listId}
        role="listbox"
        aria-label="Kunden"
        className="max-h-48 overflow-y-auto rounded-sm border border-line"
      >
        {hits.length === 0 && !loading ? (
          <li className="px-3 py-2 text-body-sm text-ink-muted">Keine Konten.</li>
        ) : (
          hits.map((item) => (
            <li key={item.id} role="presentation">
              <button
                type="button"
                role="option"
                aria-selected="false"
                className="flex min-control w-full items-center px-3 text-left text-body text-ink hover:bg-surface-muted focus-visible:outline focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-violet"
                onClick={() => onSelect(item)}
              >
                {item.name}
              </button>
            </li>
          ))
        )}
      </ul>
    </div>
  );
}
