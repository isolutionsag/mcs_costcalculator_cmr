"use client";

import { useEffect, useRef } from "react";
import { Button, Status } from "@/components/ui";
import { cn } from "@/lib/cn";
import { formatChf } from "@/lib/format";
import {
  buildSummarySections,
  totalForCalculation,
  type SummarySection,
} from "@/lib/totals";
import type { Calculation } from "@/lib/data/types";

export interface SummaryPreviewProps {
  calculation: Calculation;
  highlightedBausteinIds?: string[];
  onOpenInFlow?: () => void;
  className?: string;
}

/** Vorschau der Zusammenfassung — nutzt dieselbe Calc-Logik wie Phase 2. */
export function SummaryPreview({
  calculation,
  highlightedBausteinIds = [],
  onOpenInFlow,
  className,
}: SummaryPreviewProps) {
  const selection = buildSummarySections(calculation, {
    includeBausteinIds: highlightedBausteinIds,
    omitEmpty: true,
    scope: "selection",
  });
  const billed = buildSummarySections(calculation, {
    includeBausteinIds: highlightedBausteinIds,
    omitEmpty: true,
    scope: "billed",
  });
  const total = totalForCalculation(calculation);
  const highlightSet = new Set(highlightedBausteinIds);
  const scrollerRef = useRef<HTMLDivElement>(null);
  const includedKey = selection
    .flatMap((section) => section.lines.map((line) => line.baustein.id))
    .join("|");

  useEffect(() => {
    scrollerRef.current?.scrollTo({ top: 0 });
  }, [calculation.id, includedKey]);

  return (
    <div className={cn("flex h-full flex-col", className)}>
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-line pb-4">
        <div>
          <p className="text-caption text-ink-muted">Vorschau Zusammenfassung</p>
          <h2 className="text-h2 text-ink">{calculation.name}</h2>
        </div>
        <Status variant={calculation.status} />
      </div>

      <div ref={scrollerRef} className="flex-1 overflow-y-auto py-6">
        <div className="flex flex-col gap-8">
          <PreviewGroup
            title="Alles"
            hint="Alle gesetzten Positionen."
            empty="Nichts ausgewählt"
            sections={selection}
            highlightSet={highlightSet}
          />
          <PreviewGroup
            title="Abrechnung"
            hint="Nur Positionen mit Betrag."
            empty="Nichts abgerechnet"
            sections={billed}
            highlightSet={highlightSet}
          />
        </div>
      </div>

      <div className="border-t border-line pt-4">
        <div className="mb-4 flex items-center justify-between gap-3">
          <p className="text-h2 text-ink">Total pro Monat</p>
          <p className="text-h2 text-ink tabular-nums">{formatChf(total)}</p>
        </div>
        {onOpenInFlow ? (
          <Button type="button" variant="secondary" className="w-full" onClick={onOpenInFlow}>
            Im Ablauf öffnen
          </Button>
        ) : null}
      </div>
    </div>
  );
}

function PreviewGroup({
  title,
  hint,
  empty,
  sections,
  highlightSet,
}: {
  title: string;
  hint: string;
  empty: string;
  sections: SummarySection[];
  highlightSet: Set<string>;
}) {
  return (
    <div className="flex flex-col gap-8">
      <div>
        <h3 className="text-body font-medium text-ink">{title}</h3>
        <p className="text-body-sm text-ink-muted">{hint}</p>
      </div>
      {sections.length === 0 ? (
        <p className="text-body-sm text-ink-muted">{empty}</p>
      ) : (
        sections.map((section) => (
          <section key={section.step.nummer}>
            <h4 className="border-b-2 border-ink pb-2 text-body font-medium text-ink">
              {section.title}
            </h4>
            <ul className="mt-1 divide-y divide-line" role="list">
              {section.lines.map((line) => (
                <li
                  key={line.baustein.id}
                  className={cn(
                    "grid grid-cols-[1fr_auto_auto_auto] items-center gap-3 rounded-sm px-2 py-3 transition-colors",
                    highlightSet.has(line.baustein.id) && "bg-aurora-violet",
                  )}
                >
                  <p className="text-body text-ink">{line.baustein.name}</p>
                  <p className="text-right text-body-sm text-ink-muted tabular-nums">
                    {line.line.quantity}×
                  </p>
                  <p className="text-right text-body-sm text-ink-muted tabular-nums">
                    {line.baustein.preisOffen
                      ? "Preis offen"
                      : formatChf(line.unitPrice)}
                  </p>
                  <p className="text-right text-figure text-ink tabular-nums">
                    {line.baustein.preisOffen
                      ? "Preis offen"
                      : formatChf(line.total)}
                  </p>
                </li>
              ))}
            </ul>
            <div className="mt-3 flex items-baseline justify-between gap-4 border-t border-ink pt-3">
              <p className="text-body text-ink">Total</p>
              <p className="text-figure text-ink tabular-nums">
                {formatChf(section.subtotal)}
              </p>
            </div>
          </section>
        ))
      )}
    </div>
  );
}
