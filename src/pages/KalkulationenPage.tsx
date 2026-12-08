import { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { NewCalculationDialog } from "@/components/kalkulation/new-calculation-dialog";
import {
  Button,
  EmptyState,
  Pager,
  SearchField,
  SelectField,
  Status,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
  TableSkeleton,
} from "@/components/ui";
import {
  ApiError,
  CALCULATION_STATUSES,
  CALCULATION_TYPES,
  DEFAULT_PAGE_SIZE,
  getApi,
} from "@/lib/api";
import type {
  Calculation,
  CalculationStatus,
  CalculationType,
} from "@/lib/data/types";
import { formatDateDe } from "@/lib/format-date";
import { formatChf } from "@/lib/format";
import { totalForCalculation } from "@/lib/totals";

function statusLabel(status: CalculationStatus): string {
  if (status === "entwurf") return "Entwurf";
  if (status === "in-pruefung") return "In Prüfung";
  if (status === "fertig") return "Fertig";
  return "Fehler";
}

export function KalkulationenPage() {
  const navigate = useNavigate();
  const [query, setQuery] = useState("");
  const [type, setType] = useState<CalculationType | "alle">("alle");
  const [status, setStatus] = useState<CalculationStatus | "alle">("alle");
  const [items, setItems] = useState<Calculation[]>([]);
  const [page, setPage] = useState(1);
  const [skipTokens, setSkipTokens] = useState<(string | null)[]>([null]);
  const [nextSkipToken, setNextSkipToken] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(
    async (skipToken: string | null, pageNumber: number) => {
      setLoading(true);
      setError(null);
      try {
        const result = await getApi().listCalculations({
          query,
          type,
          status,
          skipToken,
          pageSize: DEFAULT_PAGE_SIZE,
        });
        setItems(result.items);
        setNextSkipToken(result.nextSkipToken);
        setPage(pageNumber);
      } catch (err) {
        console.error(err);
        setError(
          err instanceof ApiError && err.code === "forbidden"
            ? err.message
            : "Die Daten konnten nicht geladen werden. Bitte erneut versuchen.",
        );
        setItems([]);
      } finally {
        setLoading(false);
      }
    },
    [query, type, status],
  );

  useEffect(() => {
    setSkipTokens([null]);
    void load(null, 1);
  }, [load]);

  function openCalculation(id: string) {
    navigate(`/kalkulation/${id}?schritt=1`);
  }

  return (
    <div className="flex min-h-screen flex-col px-8 py-8">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <h1 className="text-title text-ink">Kalkulation</h1>
        <NewCalculationDialog
          onCreated={(id) => openCalculation(id)}
        />
      </div>

      <div className="mt-8 grid gap-4 md:grid-cols-3">
        <SearchField
          id="calc-search"
          label="Suche"
          placeholder="Name, Kunde, Ersteller"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
        />
        <SelectField
          id="calc-type"
          label="Typ"
          value={type}
          onValueChange={(value) =>
            setType(value as CalculationType | "alle")
          }
          options={[
            { value: "alle", label: "Alle Typen" },
            ...CALCULATION_TYPES.map((item) => ({
              value: item,
              label: item,
            })),
          ]}
        />
        <SelectField
          id="calc-status"
          label="Status"
          value={status}
          onValueChange={(value) =>
            setStatus(value as CalculationStatus | "alle")
          }
          options={[
            { value: "alle", label: "Alle Status" },
            ...CALCULATION_STATUSES.map((item) => ({
              value: item,
              label: statusLabel(item),
            })),
          ]}
        />
      </div>

      <div className="mt-8 flex-1">
        {loading ? (
          <TableSkeleton />
        ) : error ? (
          <div className="flex flex-col items-start gap-3 py-8">
            <p className="text-body text-ink">{error}</p>
            <Button
              variant="secondary"
              onClick={() => void load(skipTokens[page - 1] ?? null, page)}
            >
              Erneut versuchen
            </Button>
          </div>
        ) : items.length === 0 ? (
          <EmptyState
            title="Nichts gefunden"
            description="Passe Suche oder Filter an oder erstelle eine neue Kalkulation."
          />
        ) : (
          <Table>
            <TableHeader>
              <TableRow className="hover:bg-transparent">
                <TableHead>Kalkulation</TableHead>
                <TableHead>Typ</TableHead>
                <TableHead>Erstellt von</TableHead>
                <TableHead>Status</TableHead>
                <TableHead align="right">Total / Monat</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {items.map((item) => (
                <TableRow
                  key={item.id}
                  className="cursor-pointer"
                  tabIndex={0}
                  role="link"
                  aria-label={`${item.name} öffnen`}
                  onClick={() => openCalculation(item.id)}
                  onKeyDown={(event) => {
                    if (event.key === "Enter" || event.key === " ") {
                      event.preventDefault();
                      openCalculation(item.id);
                    }
                  }}
                >
                  <TableCell>
                    <p className="font-medium text-ink">{item.name}</p>
                    <p className="text-body-sm text-ink-muted">
                      {item.customer}
                    </p>
                  </TableCell>
                  <TableCell>{item.type}</TableCell>
                  <TableCell>
                    <p>{item.createdBy}</p>
                    <p className="text-body-sm text-ink-muted">
                      {formatDateDe(item.createdAt)}
                    </p>
                  </TableCell>
                  <TableCell>
                    <Status variant={item.status} />
                  </TableCell>
                  <TableCell numeric>
                    {formatChf(totalForCalculation(item))}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </div>

      <div className="mt-6">
        <Pager
          page={page}
          canGoBack={page > 1}
          canGoForward={Boolean(nextSkipToken)}
          loading={loading}
          onBack={() => {
            const prev = Math.max(1, page - 1);
            void load(skipTokens[prev - 1] ?? null, prev);
          }}
          onForward={() => {
            if (!nextSkipToken) return;
            setSkipTokens((prev) => {
              const next = [...prev];
              next[page] = nextSkipToken;
              return next;
            });
            void load(nextSkipToken, page + 1);
          }}
        />
        <p className="mt-2 text-caption text-ink-muted">
          Paging über Seitenmarken (kein Offset). Max. {DEFAULT_PAGE_SIZE} pro
          Seite.
        </p>
      </div>
    </div>
  );
}
