import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  Button,
  EmptyState,
  SearchField,
  SelectField,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
  TableSkeleton,
} from "@/components/ui";
import {
  LOKALE_TEST_OPPORTUNITY,
  listOpportunities,
  type CrmOpportunity,
} from "@/lib/data/crm";
import { pruefeCrmSchreiben } from "@/lib/presales/crm-schreiben";
import { getFall } from "@/lib/presales/fall";
import { formatDateDe } from "@/lib/format-date";

type StatusFilter = "alle" | "neu" | "gespraech" | "abgeschlossen";

function zeilenStatus(item: CrmOpportunity): {
  key: Exclude<StatusFilter, "alle"> | "lokal";
  label: string;
  dot: string;
} {
  if (item.id === LOKALE_TEST_OPPORTUNITY.id) {
    return { key: "lokal", label: "Nur lokal", dot: "bg-ink-muted" };
  }
  const fall = getFall(item.id);
  if (fall?.status === "abgeschlossen") {
    return { key: "abgeschlossen", label: "Abgeschlossen", dot: "bg-status-ok" };
  }
  if (fall) return { key: "gespraech", label: "Gespräch", dot: "bg-status-warn" };
  return { key: "neu", label: "Neu", dot: "bg-status-info" };
}

export function PresalesPage() {
  const navigate = useNavigate();
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState<StatusFilter>("alle");
  const [items, setItems] = useState<CrmOpportunity[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [crmHinweis, setCrmHinweis] = useState<string | null>(null);
  const [crmPrueft, setCrmPrueft] = useState(false);

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      setLoading(true);
      try {
        const rows = await listOpportunities();
        if (!cancelled) {
          setItems(rows);
          setError(null);
        }
      } catch (err) {
        if (!cancelled) {
          setItems([LOKALE_TEST_OPPORTUNITY]);
          setError(
            err instanceof Error
              ? err.message
              : "Die Opportunities konnten nicht gelesen werden.",
          );
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const needle = query.trim().toLocaleLowerCase("de-CH");
  const visible = items.filter((item) => {
    const textOk =
      !needle ||
      item.name.toLocaleLowerCase("de-CH").includes(needle) ||
      item.customer.toLocaleLowerCase("de-CH").includes(needle);
    if (!textOk) return false;
    if (status === "alle") return true;
    return zeilenStatus(item).key === status;
  });
  const testPasst = (() => {
    const textOk =
      !needle ||
      LOKALE_TEST_OPPORTUNITY.name.toLocaleLowerCase("de-CH").includes(needle) ||
      LOKALE_TEST_OPPORTUNITY.customer.toLocaleLowerCase("de-CH").includes(needle);
    if (!textOk) return false;
    if (status !== "alle" && zeilenStatus(LOKALE_TEST_OPPORTUNITY).key !== status) {
      return false;
    }
    return !visible.some((item) => item.id === LOKALE_TEST_OPPORTUNITY.id);
  })();
  const rows = [...(testPasst ? [LOKALE_TEST_OPPORTUNITY] : []), ...visible];

  function openOpportunity(id: string) {
    navigate(`/presales/${id}`);
  }

  return (
    <div className="flex min-h-screen flex-col px-8 py-8">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <h1 className="text-title text-ink">Opportunity</h1>
        <Button
          type="button"
          variant="secondary"
          disabled={crmPrueft}
          onClick={() => {
            setCrmPrueft(true);
            void pruefeCrmSchreiben()
              .then((result) => setCrmHinweis(result.message))
              .finally(() => setCrmPrueft(false));
          }}
        >
          {crmPrueft ? "Prüfen…" : "CRM-Schreiben prüfen"}
        </Button>
      </div>

      {crmHinweis ? (
        <p className="mt-4 text-body text-ink" role="status">
          {crmHinweis}
        </p>
      ) : null}

      <div className="mt-8 grid gap-4 md:grid-cols-3">
        <div className="md:col-span-2">
          <SearchField
            id="presales-suche"
            label="Suche"
            placeholder="Name, Kunde"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
          />
        </div>
        <SelectField
          id="presales-status"
          label="Status"
          value={status}
          onValueChange={(value) => setStatus(value as StatusFilter)}
          options={[
            { value: "alle", label: "Alle Status" },
            { value: "neu", label: "Neu" },
            { value: "gespraech", label: "Gespräch" },
            { value: "abgeschlossen", label: "Abgeschlossen" },
          ]}
        />
      </div>

      {error ? (
        <p className="mt-4 text-body text-ink" role="status">
          {error} Der lokale Testfall bleibt verfügbar.
        </p>
      ) : null}

      <div className="mt-8 flex-1">
        {loading ? (
          <TableSkeleton />
        ) : rows.length === 0 ? (
          <EmptyState
            title="Nichts gefunden"
            description="Passe Suche oder Filter an."
          />
        ) : (
          <Table>
            <TableHeader>
              <TableRow className="hover:bg-transparent">
                <TableHead>Opportunity</TableHead>
                <TableHead>Datum</TableHead>
                <TableHead>Status</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.map((item) => {
                const stand = zeilenStatus(item);
                const fall = getFall(item.id);
                return (
                  <TableRow
                    key={item.id}
                    className="cursor-pointer"
                    tabIndex={0}
                    role="link"
                    aria-label={`${item.name} öffnen`}
                    onClick={() => openOpportunity(item.id)}
                    onKeyDown={(event) => {
                      if (event.key === "Enter" || event.key === " ") {
                        event.preventDefault();
                        openOpportunity(item.id);
                      }
                    }}
                  >
                    <TableCell>
                      <p className="font-medium text-ink">{item.name}</p>
                      <p className="text-body-sm text-ink-muted">{item.customer}</p>
                    </TableCell>
                    <TableCell>
                      {fall ? formatDateDe(fall.datum) : "—"}
                    </TableCell>
                    <TableCell>
                      <span className="inline-flex items-center gap-2 text-body-sm text-ink">
                        <span
                          className={`size-2.5 shrink-0 rounded-full ${stand.dot}`}
                          aria-hidden
                        />
                        {stand.label}
                      </span>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        )}
      </div>
    </div>
  );
}
