import { useState } from "react";
import {
  NumberInput,
  PriceDisplay,
  SegmentedControl,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui";
import { DiscountField } from "@/components/kalkulation/discount-field";
import { listBausteineForStep } from "@/lib/api";
import { applyWaasPackageLines } from "@/lib/calc";
import { getBenchmark } from "@/lib/data/benchmark";
import type {
  Calculation,
  LineState,
  PricingModel,
  StepDefinition,
} from "@/lib/data/types";
import { waasPackages } from "@/lib/data/waas-management";
import { formatChf } from "@/lib/format";
import { cn } from "@/lib/cn";
import { useCalculationStore } from "@/lib/store/calculation-store";
import { computeLine } from "@/lib/totals";

export function EntscheidungView({
  calculation,
  step,
  onPatchLine,
}: {
  calculation: Calculation;
  step: StepDefinition;
  onPatchLine?: (bausteinId: string, patch: Partial<LineState>) => void;
}) {
  const storeSetLine = useCalculationStore((s) => s.setLine);
  const storeUpdate = useCalculationStore((s) => s.update);
  const showDiscount = useCalculationStore(
    (s) => s.settings.showDiscountByDefault,
  );
  const bausteine = listBausteineForStep(step);
  const showPackages =
    step.sectorId === "waas" && step.productFilter === "Betrieb";
  const [activePackageId, setActivePackageId] = useState<string | null>(null);

  function patch(bausteinId: string, next: Partial<LineState>) {
    if (onPatchLine) onPatchLine(bausteinId, next);
    else storeSetLine(calculation.id, bausteinId, next);
  }

  function applyPackage(packageId: string) {
    if (activePackageId === packageId) {
      setActivePackageId(null);
      return;
    }
    const pkg = waasPackages.find((p) => p.id === packageId);
    if (!pkg) return;
    const qty =
      bausteine
        .map((b) => calculation.lines[b.id]?.quantity)
        .find((q) => q != null && q > 0) ?? 1;
    const lines = applyWaasPackageLines(calculation.lines, pkg, qty);
    storeUpdate(calculation.id, { lines });
    setActivePackageId(packageId);
  }

  return (
    <div className="space-y-6">
      {showPackages ? (
        <div className="space-y-2">
          <p className="text-body-sm font-medium text-ink">Pakete</p>
          <div className="flex flex-wrap gap-2">
            {waasPackages.map((pkg) => {
              const active = activePackageId === pkg.id;
              return (
                <button
                  key={pkg.id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => applyPackage(pkg.id)}
                  className={cn(
                    "min-control rounded-md px-4 text-body-sm font-medium",
                    "transition-colors duration-[var(--segmented-motion)] motion-reduce:transition-none",
                    active
                      ? "bg-surface text-ink shadow-segment"
                      : "bg-surface-muted text-ink-muted",
                  )}
                >
                  {pkg.name}
                </button>
              );
            })}
          </div>
        </div>
      ) : null}

      <Table>
        <TableHeader>
          <TableRow className="hover:bg-transparent">
            <TableHead>Baustein</TableHead>
            <TableHead>Enthalten</TableHead>
            <TableHead>Preismodell</TableHead>
            <TableHead align="right">Anzahl</TableHead>
            {showDiscount ? <TableHead align="right">Rabatt %</TableHead> : null}
            <TableHead align="right">Total</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {bausteine.map((baustein) => {
            const computed = computeLine(calculation, baustein);
            const included = computed.line.included;
            const isPauschal = computed.pricingModel === "pauschal";
            const showModelSwitch = Boolean(baustein.pricingModelSwitch);
            const typ = baustein.typ ?? "ja_nein";
            const benchmark = getBenchmark(baustein.benchmarkId);
            const incidentOn =
              baustein.incidentSwitch &&
              computed.line.incidentManagement !== false;

            return (
              <TableRow key={baustein.id} className="hover:bg-surface-muted">
                <TableCell>
                  <p className="font-medium text-ink">{baustein.name}</p>
                  <p className="text-body-sm text-ink-muted">
                    {isPauschal
                      ? `${formatChf(computed.unitPrice)} pauschal / Monat`
                      : `${formatChf(computed.unitPrice)} ${baustein.unitLabel}`}
                  </p>
                  {benchmark &&
                  benchmark.mean != null &&
                  benchmark.lower != null &&
                  benchmark.upper != null ? (
                    <p className="mt-1 text-body-sm text-ink-muted">
                      Benchmark: Mittelwert {formatChf(benchmark.mean)},
                      Bandbreite {formatChf(benchmark.lower)} bis{" "}
                      {formatChf(benchmark.upper)}
                    </p>
                  ) : null}
                </TableCell>
                <TableCell className="align-middle">
                  <div className="flex flex-col items-start justify-center gap-2">
                    {typ === "auswahl" && baustein.auspraegungen?.length ? (
                      <SegmentedControl
                        ariaLabel={`${baustein.name} Ausprägung`}
                        value={
                          computed.line.selectedOptionId ??
                          baustein.defaultOptionId ??
                          baustein.auspraegungen[0].id
                        }
                        onChange={(value) =>
                          patch(baustein.id, {
                            included: true,
                            selectedOptionId: value,
                            quantity:
                              computed.line.quantity ||
                              baustein.defaultQuantity ||
                              1,
                          })
                        }
                        options={
                          baustein.auspraegungen
                            .slice(0, 3)
                            .map((o) => ({
                              value: o.id,
                              label: o.name,
                            })) as [
                            { value: string; label: string },
                            { value: string; label: string },
                          ]
                        }
                      />
                    ) : (
                      <SegmentedControl
                        ariaLabel={`${baustein.name} enthalten`}
                        value={included ? "ja" : "nein"}
                        onChange={(value) =>
                          patch(baustein.id, {
                            included: value === "ja",
                            quantity:
                              computed.line.quantity ||
                              baustein.defaultQuantity ||
                              1,
                            pricingModel:
                              computed.line.pricingModel ??
                              baustein.pricingModel,
                          })
                        }
                        options={[
                          { value: "ja", label: "Ja" },
                          { value: "nein", label: "Nein" },
                        ]}
                      />
                    )}
                    {baustein.incidentSwitch ? (
                      <SegmentedControl
                        size="sm"
                        disabled={!included}
                        ariaLabel={`${baustein.name} Incident Management`}
                        value={incidentOn ? "inkl" : "exkl"}
                        onChange={(value) =>
                          patch(baustein.id, {
                            incidentManagement: value === "inkl",
                          })
                        }
                        options={[
                          { value: "inkl", label: "inkl. Incident" },
                          { value: "exkl", label: "exkl. Incident" },
                        ]}
                      />
                    ) : null}
                  </div>
                </TableCell>
                <TableCell>
                  {showModelSwitch ? (
                    <SegmentedControl
                      ariaLabel={`${baustein.name} Preismodell`}
                      value={computed.pricingModel}
                      onChange={(value) =>
                        patch(baustein.id, {
                          pricingModel: value as PricingModel,
                        })
                      }
                      options={[
                        { value: "pro-einheit", label: "pro User" },
                        { value: "pauschal", label: "Pauschal" },
                      ]}
                    />
                  ) : (
                    <span className="text-body-sm text-ink-muted">
                      {baustein.pricingModel === "pauschal"
                        ? "Pauschal"
                        : "pro Einheit"}
                    </span>
                  )}
                </TableCell>
                <TableCell>
                  {isPauschal ? (
                    <span className="block text-right text-body-sm text-ink-muted">
                      —
                    </span>
                  ) : (
                    <NumberInput
                      className="ml-auto max-w-28"
                      value={computed.line.quantity}
                      min={0}
                      step={1}
                      disabled={!included && typ !== "auswahl"}
                      aria-label={`Anzahl ${baustein.name}`}
                      onChange={(event) =>
                        patch(baustein.id, {
                          quantity: Number(event.target.value) || 0,
                          included: typ === "auswahl" ? true : included,
                        })
                      }
                    />
                  )}
                </TableCell>
                {showDiscount ? (
                  <TableCell>
                    <DiscountField
                      className="ml-auto"
                      baustein={baustein}
                      value={computed.line.discountPercent}
                      disabled={!included && typ !== "auswahl"}
                      onChange={(discountPercent) =>
                        patch(baustein.id, { discountPercent })
                      }
                    />
                  </TableCell>
                ) : null}
                <TableCell numeric>
                  <PriceDisplay
                    amount={computed.total}
                    originalAmount={
                      computed.savings > 0 ? computed.fullTotal : undefined
                    }
                  />
                </TableCell>
              </TableRow>
            );
          })}
        </TableBody>
      </Table>
    </div>
  );
}
