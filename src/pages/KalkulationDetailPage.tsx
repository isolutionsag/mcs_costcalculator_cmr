import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Link,
  useNavigate,
  useParams,
  useSearchParams,
} from "react-router-dom";
import { AuswahlView } from "@/components/kalkulation/auswahl-view";
import { EntscheidungView } from "@/components/kalkulation/entscheidung-view";
import { SummaryView } from "@/components/kalkulation/summary-view";
import {
  Button,
  ExportMenu,
  Status,
  Stepper,
  TableSkeleton,
} from "@/components/ui";
import {
  ApiError,
  getApi,
  requestedDataSource,
  getSector,
  getStep,
  listSteps,
} from "@/lib/api";
import type { Calculation, LineState } from "@/lib/data/types";
import { exportAndDownload } from "@/lib/export/run-export";
import { formatChf } from "@/lib/format";
import { showsApprovals, type Rolle } from "@/lib/profile/profil";
import { useAutosave } from "@/lib/hooks/use-autosave";
import {
  hasOneTimeSelection,
  oneTimeTotalForCalculation,
  totalForCalculation,
} from "@/lib/totals";

function formatLabel(format: string): string {
  if (format === "entscheidung") return "Entscheidung";
  if (format === "auswahl") return "Auswahl";
  return "Übersicht";
}

export function KalkulationDetailPage({
  calculationId,
}: {
  calculationId?: string;
} = {}) {
  const params = useParams<{ id: string }>();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const id = calculationId ?? params.id ?? "";

  const [calculation, setCalculation] = useState<Calculation | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [banner, setBanner] = useState<string | null>(null);
  const [exporting, setExporting] = useState<string | null>(null);
  const [role, setRole] = useState<Rolle | null>(null);

  const steps = listSteps();
  const stepNumber = Math.min(
    steps[steps.length - 1]?.nummer ?? 1,
    Math.max(1, Number(searchParams.get("schritt") ?? "1") || 1),
  );
  const step = getStep(stepNumber) ?? steps[0];
  const readonly = calculation?.status !== "entwurf";
  const { status, queueLine, saveNow } = useAutosave(
    calculation,
    Boolean(readonly),
  );

  const [addonTab, setAddonTab] = useState(step.tabs?.[0]?.id ?? "security");

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const api = getApi();
      if (requestedDataSource(import.meta.env.VITE_DATA_SOURCE) === "platform") {
        await api.listBausteine();
      }
      const profil = await api.ensureBenutzerprofil().catch(() => null);
      if (profil) setRole(profil.rolle);
      const item = await api.getCalculation(id);
      if (item) {
        setCalculation({
          ...item,
          defaultBookingType: item.defaultBookingType ?? profil?.standardZahlungsmodell,
        });
      } else {
        setCalculation(null);
        setError("Kalkulation nicht gefunden");
      }
    } catch (err) {
      console.error(err);
      setError(
        err instanceof ApiError
          ? err.message
          : "Die Daten konnten nicht geladen werden. Bitte erneut versuchen.",
      );
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    void load();
  }, [load]);

  useEffect(() => {
    setBanner(null);
    setAddonTab(step.tabs?.[0]?.id ?? "security");
  }, [step.nummer, step.tabs]);

  const patchLine = useCallback(
    (bausteinId: string, patch: Partial<LineState>) => {
      setCalculation((current) => {
        if (!current || current.status !== "entwurf") return current;
        const nextLine: LineState = {
          ...(current.lines[bausteinId] ?? {
            included: false,
            quantity: 1,
            discountPercent: null,
          }),
          ...patch,
        };
        queueLine(bausteinId, nextLine);
        return {
          ...current,
          lines: { ...current.lines, [bausteinId]: nextLine },
        };
      });
    },
    [queueLine],
  );

  const sectorLabel = useMemo(() => {
    if (step.sectorId === "alle") return "Alle";
    return getSector(step.sectorId)?.name ?? step.sectorId;
  }, [step.sectorId]);

  const modeLabel = useMemo(() => {
    if (step.hasProfitNpoSwitch) {
      return calculation?.licenseMode === "npo" ? "NPO" : "Profit";
    }
    if (step.tabs) {
      return step.tabs.find((tab) => tab.id === addonTab)?.label ?? "—";
    }
    return "—";
  }, [step, addonTab, calculation?.licenseMode]);

  const prevStep = getStep(step.nummer - 1);
  const nextStep = getStep(step.nummer + 1);

  function goToStep(nummer: number) {
    navigate(`/kalkulation/${id}?schritt=${nummer}`);
  }

  async function withAuthor(source: Calculation): Promise<Calculation> {
    try {
      const profil = await getApi().ensureBenutzerprofil();
      if (profil.anzeigename.trim()) {
        return { ...source, createdBy: profil.anzeigename.trim() };
      }
    } catch (err) {
      console.error(err);
    }
    return source;
  }

  async function handleExport(kind: "docx" | "xlsx" | "pdf") {
    if (!calculation || exporting) return;
    setExporting(kind);
    setBanner(null);
    try {
      if (calculation.status === "entwurf") {
        await saveNow();
        const refreshed = await getApi().getCalculation(calculation.id);
        if (refreshed) setCalculation(refreshed);
        await exportAndDownload(await withAuthor(refreshed ?? calculation), kind);
      } else {
        await exportAndDownload(await withAuthor(calculation), kind);
      }
      setBanner(
        kind === "docx"
          ? "Word-Export erstellt."
          : kind === "xlsx"
            ? "Excel-Export erstellt."
            : "PDF-Export erstellt.",
      );
    } catch (err) {
      console.error(err);
      setBanner("Export fehlgeschlagen. Erneut versuchen");
    } finally {
      setExporting(null);
    }
  }

  if (loading) {
    return (
      <div className="px-8 py-8">
        <TableSkeleton rows={6} />
      </div>
    );
  }

  if (error || !calculation) {
    return (
      <div className="px-8 py-8">
        <p className="text-h2 text-ink">{error ?? "Kalkulation nicht gefunden"}</p>
        <div className="mt-4 flex gap-3">
          <Button variant="secondary" onClick={() => void load()}>
            Erneut versuchen
          </Button>
          <Link
            to="/kalkulation"
            className="inline-flex min-control items-center text-violet hover:underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet"
          >
            Zurück zur Liste
          </Link>
        </div>
      </div>
    );
  }

  const monthly = totalForCalculation(calculation);
  const once = oneTimeTotalForCalculation(calculation);
  const showOnce = hasOneTimeSelection(calculation);

  return (
    <div className="flex min-h-screen flex-col">
      <div className="flex-1 px-8 pt-8 pb-32">
        <Link
          to="/kalkulation"
          className="inline-flex min-control items-center text-body text-violet hover:underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet"
        >
          Zurück zur Liste
        </Link>

        <div className="mt-4 flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="text-title text-ink">{calculation.name}</h1>
            <p className="mt-1 text-body text-ink-muted">
              {calculation.customer}
              {calculation.contactPerson
                ? ` · ${calculation.contactPerson}`
                : ""}
            </p>
          </div>
          <div className="flex flex-col items-end gap-2">
            <Status variant={calculation.status} />
            {calculation.status === "in-pruefung" && role && showsApprovals(role) ? (
              <Button
                type="button"
                variant="primary"
                onClick={() => {
                  void (async () => {
                    try {
                      const approved = await getApi().approveCalculation(calculation.id);
                      setCalculation(approved);
                      setBanner("Kalkulation freigegeben.");
                    } catch (err) {
                      console.error(err);
                      setBanner(
                        err instanceof ApiError
                          ? err.message
                          : "Freigabe fehlgeschlagen. Erneut versuchen",
                      );
                    }
                  })();
                }}
              >
                Freigeben
              </Button>
            ) : null}
            <p className="text-caption text-ink-muted" aria-live="polite">
              {status === "saving"
                ? "Speichern…"
                : status === "saved"
                  ? "Gespeichert"
                  : status === "error"
                    ? "Speichern fehlgeschlagen. Erneut versuchen"
                    : "\u00a0"}
            </p>
          </div>
        </div>

        {readonly ? (
          <p className="mt-4 text-body-sm text-ink-muted" role="status">
            Diese Kalkulation ist eingereicht und schreibgeschützt.
          </p>
        ) : null}

        <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-b border-line pb-3">
          <p className="text-caption text-ink-muted">
            {sectorLabel} / {step.product} / {modeLabel}
          </p>
          <p className="text-caption text-ink-muted">
            Ansicht {formatLabel(step.format)}
          </p>
        </div>

        <div className="mt-6">
          <Stepper
            activeId={String(step.nummer)}
            steps={steps.map((item) => ({
              id: String(item.nummer),
              label: item.label,
            }))}
          />
        </div>

        {banner ? (
          <p
            className="mt-4 text-body-sm text-status-ok"
            role="status"
            aria-live="polite"
          >
            {banner}
          </p>
        ) : null}

        <div
          className="mt-8"
          aria-disabled={readonly || undefined}
          data-readonly={readonly ? "true" : undefined}
        >
          <fieldset disabled={readonly} className="min-w-0 border-0 p-0">
            {step.format === "entscheidung" ? (
              <EntscheidungView
                calculation={calculation}
                step={step}
                onPatchLine={patchLine}
              />
            ) : null}
            {step.format === "auswahl" ? (
              <AuswahlView
                calculation={calculation}
                step={step}
                addonTab={addonTab}
                onAddonTabChange={setAddonTab}
                onPatchLine={patchLine}
              />
            ) : null}
            {step.format === "uebersicht" ? (
              <SummaryView calculation={calculation} />
            ) : null}
          </fieldset>
        </div>
      </div>

      <footer className="sticky bottom-0 border-t border-line bg-surface px-8 py-4">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-col gap-1">
            <p className="text-body text-ink">
              Total pro Monat{" "}
              <span className="text-figure tabular-nums">
                {formatChf(monthly)}
              </span>
            </p>
            {showOnce ? (
              <p className="text-body text-ink">
                Total einmalig{" "}
                <span className="text-figure tabular-nums">
                  {formatChf(once)}
                </span>
              </p>
            ) : null}
          </div>

          {step.format === "uebersicht" ? (
            <div className="flex flex-wrap items-center gap-3">
              <Button
                type="button"
                variant="secondary"
                disabled={readonly}
                onClick={() => {
                  void saveNow().then(() =>
                    setBanner("Entwurf gespeichert."),
                  );
                }}
              >
                Speichern
              </Button>
              <ExportMenu
                disabled={Boolean(exporting)}
                items={[
                  {
                    id: "word",
                    label:
                      exporting === "docx"
                        ? "Wird erstellt …"
                        : "Word (.docx)",
                    disabled: Boolean(exporting),
                    onSelect: () => {
                      void handleExport("docx");
                    },
                  },
                  {
                    id: "excel",
                    label:
                      exporting === "xlsx"
                        ? "Wird erstellt …"
                        : "Excel (.xlsx)",
                    disabled: Boolean(exporting),
                    onSelect: () => {
                      void handleExport("xlsx");
                    },
                  },
                  {
                    id: "pdf",
                    label: exporting === "pdf" ? "Wird erstellt …" : "PDF",
                    disabled: Boolean(exporting),
                    onSelect: () => {
                      void handleExport("pdf");
                    },
                  },
                ]}
              />
              <Button
                type="button"
                variant="primary"
                disabled={readonly}
                onClick={() => {
                  void (async () => {
                    try {
                      await saveNow();
                      const submitted = await getApi().submitCalculation(
                        calculation.id,
                      );
                      setCalculation(submitted);
                      setBanner("Kalkulation eingereicht.");
                    } catch (err) {
                      console.error(err);
                      setBanner(
                        err instanceof ApiError
                          ? err.message
                          : "Speichern fehlgeschlagen. Erneut versuchen",
                      );
                    }
                  })();
                }}
              >
                Einreichen
              </Button>
            </div>
          ) : (
            <div className="flex flex-wrap items-center gap-3">
              <Button
                type="button"
                variant="secondary"
                disabled={!prevStep}
                onClick={() => prevStep && goToStep(prevStep.nummer)}
              >
                Zurück
              </Button>
              <Button
                type="button"
                variant="primary"
                disabled={!nextStep}
                onClick={() => nextStep && goToStep(nextStep.nummer)}
              >
                {nextStep
                  ? `Weiter zu ${step.nextLabel ?? nextStep.label}`
                  : "Weiter"}
              </Button>
            </div>
          )}
        </div>
      </footer>
    </div>
  );
}
