import { Link } from "react-router-dom";
import { getStep, listBausteine } from "@/lib/api";
import { normalizeDiscount } from "@/lib/calc";
import {
  appliedLicenseTier,
  licenseAnnualRevenue,
} from "@/lib/data/lizenz-rabatt";
import { formatChf } from "@/lib/format";
import {
  buildSummarySections,
  oneTimeTotalForCalculation,
  openPriceLines,
  savingsForCalculation,
  totalForCalculation,
  type SummarySection,
} from "@/lib/totals";
import type { Calculation } from "@/lib/data/types";

export function SummaryView({ calculation }: { calculation: Calculation }) {
  const selection = buildSummarySections(calculation, {
    omitEmpty: true,
    scope: "selection",
  });
  const billed = buildSummarySections(calculation, {
    omitEmpty: true,
    scope: "billed",
  });
  const savings = savingsForCalculation(calculation);
  const total = totalForCalculation(calculation);
  const once = oneTimeTotalForCalculation(calculation);
  const openPrices = openPriceLines(calculation);
  const catalog = listBausteine();
  const licenseTier = appliedLicenseTier(calculation, catalog);
  const licenseAnnual = licenseAnnualRevenue(calculation, catalog);

  return (
    <div className="flex flex-col gap-10">
      <div className="flex flex-col gap-10">
        <div>
          <h2 className="text-h2 text-ink">Alles</h2>
          <p className="mt-1 text-body-sm text-ink-muted">
            Alle gesetzten Positionen.
          </p>
        </div>
        {selection.length === 0 ? (
          <p className="text-body-sm text-ink-muted">Nichts ausgewählt</p>
        ) : (
          selection.map((section) => (
            <SummarySectionBlock
              key={`all-${section.step.nummer}`}
              calculation={calculation}
              section={section}
              licenseTier={licenseTier}
              licenseAnnual={licenseAnnual}
            />
          ))
        )}
      </div>

      <div className="flex flex-col gap-10 border-t border-ink pt-10">
        <div>
          <h2 className="text-h2 text-ink">Abrechnung</h2>
          <p className="mt-1 text-body-sm text-ink-muted">
            Nur Positionen mit Betrag.
          </p>
        </div>
        {billed.length === 0 ? (
          <p className="text-body-sm text-ink-muted">Nichts abgerechnet</p>
        ) : (
          billed.map((section) => (
            <SummarySectionBlock
              key={`billed-${section.step.nummer}`}
              calculation={calculation}
              section={section}
              licenseTier={licenseTier}
              licenseAnnual={licenseAnnual}
            />
          ))
        )}

        {openPrices.length > 0 ? (
          <section>
            <h3 className="text-h2 text-ink">Preis offen</h3>
            <ul className="mt-2 divide-y divide-line" role="list">
              {openPrices.map((line) => (
                <li
                  key={line.baustein.id}
                  className="flex items-center justify-between gap-4 py-3"
                >
                  <p className="text-body text-ink">{line.baustein.name}</p>
                  <p className="text-body-sm text-ink-muted">Preis offen</p>
                </li>
              ))}
            </ul>
          </section>
        ) : null}

        <div className="border-t border-line pt-6">
          <div className="flex justify-between gap-4">
            <p className="text-body text-ink-muted">Rabatt total</p>
            <p className="text-figure text-ink tabular-nums">
              {formatChf(savings)}
            </p>
          </div>
          <div className="mt-3 flex justify-between gap-4">
            <p className="text-h2 text-ink">Gesamttotal pro Monat</p>
            <p className="text-h2 text-ink tabular-nums">{formatChf(total)}</p>
          </div>
          {once > 0 ? (
            <div className="mt-3 flex justify-between gap-4">
              <p className="text-h2 text-ink">Total einmalig</p>
              <p className="text-h2 text-ink tabular-nums">{formatChf(once)}</p>
            </div>
          ) : null}
        </div>
      </div>
    </div>
  );
}

function SummarySectionBlock({
  calculation,
  section,
  licenseTier,
  licenseAnnual,
}: {
  calculation: Calculation;
  section: SummarySection;
  licenseTier: number;
  licenseAnnual: number;
}) {
  return (
    <section>
      <div className="flex items-end justify-between gap-3 border-b-2 border-ink pb-3">
        <h3 className="text-h2 text-ink">{section.title}</h3>
        {getStep(section.step.nummer) ? (
          <Link
            to={`/kalkulation/${calculation.id}?schritt=${section.step.nummer}`}
            className="min-control inline-flex items-center text-body text-violet hover:underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet"
          >
            Bearbeiten
          </Link>
        ) : null}
      </div>

      <table className="mt-1 w-full border-collapse">
        <tbody>
          {section.lines.map((line) => {
            const discount = normalizeDiscount(
              line.appliedDiscount,
              line.baustein.rabattfaehig
                ? null
                : line.baustein.maxDiscountPercent,
            );
            return (
              <tr
                key={line.baustein.id}
                className="border-b border-line last:border-b-0"
              >
                <td className="py-3 pr-4 text-body text-ink">
                  {line.baustein.name}
                </td>
                <td className="w-16 py-3 text-right text-body-sm text-ink-muted tabular-nums">
                  {line.line.quantity}×
                </td>
                <td className="w-32 py-3 text-right text-figure text-ink tabular-nums">
                  {line.baustein.preisOffen
                    ? "Preis offen"
                    : formatChf(line.unitPrice)}
                </td>
                <td className="w-32 py-3 text-right text-figure text-ink tabular-nums">
                  {line.baustein.preisOffen
                    ? "Preis offen"
                    : formatChf(line.total)}
                </td>
                <td className="w-16 py-3 pl-6 text-right text-body-sm text-violet tabular-nums">
                  {discount > 0 ? `-${discount}%` : "—"}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>

      {section.step.hasProfitNpoSwitch && licenseTier > 0 ? (
        <div className="mt-3 flex items-baseline justify-between gap-4">
          <p className="text-body text-ink">Rabatt {licenseTier} %</p>
          <p className="text-body-sm text-ink-muted tabular-nums">
            Umsatz {formatChf(licenseAnnual)} pro Jahr
          </p>
        </div>
      ) : null}

      <div className="mt-3 flex items-baseline justify-between gap-4 border-t border-ink pt-3">
        <p className="text-body text-ink">Total</p>
        <p className="text-figure text-ink tabular-nums">
          {formatChf(section.subtotal)}
        </p>
      </div>
    </section>
  );
}
