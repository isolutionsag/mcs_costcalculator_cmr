import {
  NumberInput,
  SegmentedControl,
} from "@/components/ui";
import { formatChf } from "@/lib/format";
import {
  defaultSeppmailCloudState,
  ensureSeppmailCloudState,
  optionsForMode,
  seppmailCloudModes,
  seppmailCloudOptionsTotal,
} from "@/lib/data/seppmail-cloud";
import type { SeppmailCloudLineState } from "@/lib/data/types";
import { cn } from "@/lib/cn";

export function SeppmailCloudConfigurator({
  value,
  onChange,
}: {
  value?: SeppmailCloudLineState | null;
  onChange: (next: SeppmailCloudLineState) => void;
}) {
  const state = ensureSeppmailCloudState(value);
  const visible = optionsForMode(state.modeId);
  const optionsTotal = seppmailCloudOptionsTotal(state);
  const hasOpenSelected = visible.some((option) => {
    const row = state.options[option.id];
    return (
      row?.included && (option.preisOffen || option.price == null)
    );
  });

  function patch(next: SeppmailCloudLineState) {
    onChange(ensureSeppmailCloudState(next));
  }

  function setMode(modeId: string) {
    const base = defaultSeppmailCloudState(modeId);
    const allowed = new Set(optionsForMode(modeId).map((o) => o.id));
    for (const [id, row] of Object.entries(state.options)) {
      if (!base.options[id]) continue;
      base.options[id] = allowed.has(id)
        ? { ...row }
        : { included: false, quantity: row.quantity };
    }
    patch({ ...base, modeId });
  }

  function setOption(
    optionId: string,
    next: Partial<{ included: boolean; quantity: number }>,
  ) {
    const prev = state.options[optionId] ?? { included: false, quantity: 1 };
    patch({
      ...state,
      options: {
        ...state.options,
        [optionId]: {
          included: next.included ?? prev.included,
          quantity: next.quantity ?? prev.quantity,
        },
      },
    });
  }

  return (
    <div className="rounded-sm border border-line bg-surface-muted/40 p-3">
      <p className="text-caption font-medium text-ink">
        SEPPmail.cloud-Konfigurator
      </p>
      <p className="mt-1 text-caption text-ink-muted">
        Lizenzen (Partnerpreise Big Boss, vor Marge). Managed Service und 7/24
        Pikett wählst du separat unter Services.
      </p>

      <div className="mt-3">
        <p className="mb-1 text-caption text-ink-muted">Modus</p>
        <SegmentedControl
          ariaLabel="SEPPmail.cloud Modus"
          value={state.modeId}
          onChange={setMode}
          options={
            [
              {
                value: seppmailCloudModes[0]!.id,
                label: seppmailCloudModes[0]!.name,
              },
              {
                value: seppmailCloudModes[1]!.id,
                label: seppmailCloudModes[1]!.name,
              },
            ] as const
          }
        />
        <p className="mt-1 text-caption text-ink-muted">
          {seppmailCloudModes.find((m) => m.id === state.modeId)?.beschreibung}
        </p>
      </div>

      <div className="mt-3 overflow-x-auto">
        <table className="w-full min-w-[22rem] border-collapse text-left">
          <thead>
            <tr className="text-caption text-ink-muted">
              <th className="pb-2 pr-2 font-medium">Position</th>
              <th className="pb-2 pr-2 font-medium">Preis</th>
              <th className="pb-2 pr-2 font-medium">Menge</th>
              <th className="pb-2 text-right font-medium">Total / Monat</th>
            </tr>
          </thead>
          <tbody>
            {visible.map((option) => {
              const row = state.options[option.id] ?? {
                included: false,
                quantity: 1,
              };
              const open = option.preisOffen || option.price == null;
              const lineTotal =
                row.included && !open && option.price != null
                  ? option.price * Math.max(0, row.quantity)
                  : null;
              return (
                <tr
                  key={option.id}
                  className={cn(
                    "border-t border-line align-middle",
                    row.included ? "bg-surface" : "",
                  )}
                >
                  <td className="py-2 pr-2">
                    <label className="flex items-center gap-2 text-body-sm text-ink">
                      <input
                        type="checkbox"
                        className="size-4 accent-[var(--color-violet,#5b4b8a)]"
                        checked={row.included}
                        onChange={(event) =>
                          setOption(option.id, {
                            included: event.target.checked,
                          })
                        }
                      />
                      <span>{option.name}</span>
                    </label>
                  </td>
                  <td className="py-2 pr-2 text-caption tabular-nums text-ink-muted">
                    {open
                      ? "Preis offen"
                      : `${formatChf(option.price)} / User`}
                  </td>
                  <td className="py-2 pr-2">
                    <div className="w-20">
                      <NumberInput
                        id={`seppmail-qty-${option.id}`}
                        value={row.quantity}
                        min={0}
                        step={1}
                        disabled={!row.included}
                        aria-label={`Menge ${option.name}`}
                        onChange={(event) =>
                          setOption(option.id, {
                            quantity: Number(event.target.value) || 0,
                          })
                        }
                      />
                    </div>
                  </td>
                  <td className="py-2 text-right text-body-sm tabular-nums text-ink">
                    {!row.included
                      ? "—"
                      : open
                        ? "Preis offen"
                        : formatChf(lineTotal)}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <div className="mt-3 flex items-baseline justify-between gap-3 border-t border-line pt-3">
        <p className="text-caption font-medium text-ink">
          Total pro Monat (Lizenzen)
        </p>
        <p className="text-figure tabular-nums text-ink">
          {hasOpenSelected && optionsTotal === 0
            ? "Preis offen"
            : formatChf(optionsTotal)}
        </p>
      </div>
    </div>
  );
}
