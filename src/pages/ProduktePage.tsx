import { useEffect, useMemo, useState } from "react";
import { SearchField, SelectField } from "@/components/ui";
import { ApiError, getApi } from "@/lib/api";
import {
  ARTEN,
  KUNDENTYPEN,
  SEKTOREN,
  ZAHLUNGSMODELLE,
} from "@/lib/data/produkt-import/choices";
import {
  filterProdukte,
  type OberflaechenProdukt,
} from "@/lib/data/oberflaechen-produkt";
import { formatChf } from "@/lib/format";

const ALLE = "alle";

function options(values: readonly string[], ohne = false) {
  return [
    { value: ALLE, label: "Alle" },
    ...values.map((value) => ({ value, label: value })),
    ...(ohne ? [{ value: "ohne", label: "ohne Zahlungsmodell" }] : []),
  ];
}

export function ProduktePage() {
  const [rows, setRows] = useState<OberflaechenProdukt[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const [sektor, setSektor] = useState(ALLE);
  const [art, setArt] = useState(ALLE);
  const [kundentyp, setKundentyp] = useState(ALLE);
  const [zahlungsmodell, setZahlungsmodell] = useState(ALLE);

  useEffect(() => {
    let cancelled = false;
    void getApi()
      .listProducts()
      .then((items) => {
        if (!cancelled) setRows(items);
      })
      .catch((cause: unknown) => {
        if (cancelled) return;
        setError(cause instanceof ApiError ? cause.message : "Die Produkte konnten nicht geladen werden.");
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const visible = useMemo(
    () => filterProdukte(rows, { query, sektor, art, kundentyp, zahlungsmodell }),
    [rows, query, sektor, art, kundentyp, zahlungsmodell],
  );

  return (
    <div className="px-8 py-8">
      <h1 className="text-title text-ink">Produkte</h1>
      <p className="mt-2 text-body text-ink-muted">
        {visible.length} aktive Produkte
      </p>

      <div className="mt-6 grid gap-4 md:grid-cols-2 xl:grid-cols-5">
        <SearchField
          id="product-search"
          label="Suche"
          placeholder="Name oder Hinweis"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
        />
        <SelectField
          id="product-sektor"
          label="Sektor"
          value={sektor}
          onValueChange={setSektor}
          options={options(SEKTOREN)}
        />
        <SelectField
          id="product-art"
          label="Art"
          value={art}
          onValueChange={setArt}
          options={options(ARTEN)}
        />
        <SelectField
          id="product-kundentyp"
          label="Kundentyp"
          value={kundentyp}
          onValueChange={setKundentyp}
          options={options(KUNDENTYPEN)}
        />
        <SelectField
          id="product-zahlungsmodell"
          label="Zahlungsmodell"
          value={zahlungsmodell}
          onValueChange={setZahlungsmodell}
          options={options(ZAHLUNGSMODELLE, true)}
        />
      </div>

      {error ? <p className="mt-6 text-body text-status-danger">{error}</p> : null}

      <ul className="mt-6 flex flex-col gap-2">
        {visible.map((row) => (
          <li
            key={row.id}
            className="grid gap-2 rounded-md border border-line bg-surface px-4 py-3 md:grid-cols-[1fr_auto]"
          >
            <div>
              <p className="text-body font-medium text-ink">{row.name}</p>
              <p className="text-caption text-ink-muted">
                {row.sektor} · {row.art} · {row.kundentyp}
                {row.zahlungsmodell ? ` · ${row.zahlungsmodell}` : ""}
                {row.einheit ? ` · ${row.einheit}` : ""}
              </p>
              {row.voraussetzung ? (
                <p className="mt-1 text-caption text-ink-muted">{row.voraussetzung}</p>
              ) : null}
            </div>
            <p className="text-body text-ink md:text-right">{formatChf(row.verkaufspreis)}</p>
          </li>
        ))}
      </ul>
    </div>
  );
}
