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
  NumberInput,
  SegmentedControl,
  Status,
  Stepper,
  TableSkeleton,
} from "@/components/ui";
import {
  ApiError,
  getApi,
  getBaustein,
  requestedDataSource,
  getSector,
  getStep,
  listBausteineForStep,
  listSteps,
} from "@/lib/api";
import { hasNpoBookingPrice, isPerUserBaustein } from "@/lib/calc";
import type {
  Calculation,
  LicenseMode,
  LineState,
} from "@/lib/data/types";
import { exportAndDownload } from "@/lib/export/run-export";
import { formatChf } from "@/lib/format";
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

  const steps = listSteps();
  const stepNumber = Math.min(
    steps[steps.length - 1]?.nummer ?? 1,
    Math.max(1, Number(searchParams.get("schritt") ?? "1") || 1),
  );
  const step = getStep(stepNumber) ?? steps[0];
  const readonly = calculation?.status !== "entwurf";
  const {
    status,
    queueLine,
    queueLicenseMode,
    queueUserCount,
    saveNow,
  } = useAutosave(calculation, Boolean(readonly));

  const [addonTab, setAddonTab] = useState(step.tabs?.[0]?.id ?? "security");

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const api = getApi();
      if (requestedDataSource(import.meta.env.VITE_DATA_SOURCE) === "platform") {
        await api.listBausteine();
      }
      const item = await api.getCalculation(id);
      if (item) setCalculation(item);
      else {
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

  const setUserCount = useCallback(
    (raw: number) => {
      const nextCount = Math.max(1, Math.floor(raw) || 1);
      setCalculation((current) => {
        if (!current || current.status !== "entwurf") return current;
        const previous = Math.max(1, current.userCount ?? 1);
        if (nextCount === previous) return current;
        const lines = { ...current.lines };
        for (const [id, line] of Object.entries(lines)) {
          if (!line.included || line.quantity !== previous) continue;
          const baustein = getBaustein(id);
          if (
            !baustein ||
            !isPerUserBaustein(baustein, line.pricingModel)
          ) {
            continue;
          }
          const nextLine = { ...line, quantity: nextCount };
          lines[id] = nextLine;
          queueLine(id, nextLine);
        }
        queueUserCount(nextCount);
        return { ...current, userCount: nextCount, lines };
      });
    },
    [queueLine, queueUserCount],
  );

  const patchLicenseMode = useCallback(
    (mode: LicenseMode) => {
      setCalculation((current) => {
        if (!current || current.status !== "entwurf") return current;
        const lines = { ...current.lines };
        if (mode === "npo") {
          const licenseStep = listSteps().find((item) => item.hasProfitNpoSwitch);
          if (licenseStep) {
            for (const baustein of listBausteineForStep(licenseStep)) {
              const line = lines[baustein.id];
              const hasNpo =
                hasNpoBookingPrice(baustein) || baustein.priceNpo != null;
              if (line?.included && !hasNpo) {
                const nextLine = { ...line, included: false };
                lines[baustein.id] = nextLine;
                queueLine(baustein.id, nextLine);
              }
            }
          }
        }
        queueLicenseMode(mode);
        return { ...current, licenseMode: mode, lines };
      });
    },
    [queueLicenseMode, queueLine],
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

  async function handleExport(kind: "docx" | "xlsx" | "pdf") {
    if (!calculation || exporting) return;
    setExporting(kind);
    setBanner(null);
    try {
      if (calculation.status === "entwurf") {
        await saveNow();
        const refreshed = await getApi().getCalculation(calculation.id);
        if (refreshed) setCalculation(refreshed);
        await exportAndDownload(refreshed ?? calculation, kind);
      } else {
        await exportAndDownload(calculation, kind);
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

        <div className="mt-4 flex flex-wrap items-start justify-between gap-4">
          <div>
            <h1 className="text-title text-ink">{calculation.name}</h1>
            <p className="mt-1 text-body text-ink-muted">
              {calculation.customer}
              {calculation.contactPerson
                ? ` · ${calculation.contactPerson}`
                : ""}
            </p>
          </div>
          <div className="flex flex-wrap items-end gap-3">
            <div className="flex items-end gap-2">
              <label
                htmlFor="user-count"
                className="pb-2 text-caption text-ink-muted"
              >
                User
              </label>
              <NumberInput
                id="user-count"
                className="w-20"
                min={1}
                step={1}
                disabled={readonly}
                aria-label="Anzahl User"
                value={calculation.userCount ?? 1}
                onChange={(event) => setUserCount(Number(event.target.value))}
              />
            </div>
            <SegmentedControl
              size="sm"
              disabled={readonly}
              ariaLabel="Lizenzmodell"
              value={calculation.licenseMode}
              onChange={patchLicenseMode}
              options={[
                { value: "profit", label: "Kommerziell" },
                { value: "npo", label: "NPO" },
              ]}
            />
          </div>
          <div className="flex flex-col items-end gap-2">
            <Status variant={calculation.status} />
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
