import { NumberInput } from "@/components/ui";
import { allowsDiscount } from "@/lib/calc";
import type { Baustein } from "@/lib/data/types";
import { useState } from "react";

export function DiscountField({
  baustein,
  value,
  disabled,
  id,
  className,
  onChange,
}: {
  baustein: Baustein;
  value: number | null;
  disabled?: boolean;
  id?: string;
  className?: string;
  onChange: (next: number | null) => void;
}) {
  const allowed = allowsDiscount(baustein);
  const max = baustein.maxDiscountPercent ?? 0;
  const [error, setError] = useState<string | null>(null);

  if (!allowed) {
    return (
      <div className={className}>
        <NumberInput
          id={id}
          className="max-w-28"
          value=""
          disabled
          placeholder="—"
          aria-label={`Rabatt ${baustein.name}`}
        />
        <p className="mt-1 text-caption text-ink-muted">
          Kein Rabatt vorgesehen
        </p>
      </div>
    );
  }

  return (
    <div className={className}>
      <NumberInput
        id={id}
        className="max-w-28"
        value={value ?? ""}
        min={0}
        max={max}
        step={0.5}
        placeholder="0"
        disabled={disabled}
        aria-label={`Rabatt ${baustein.name}`}
        aria-invalid={Boolean(error)}
        onChange={(event) => {
          const raw = event.target.value;
          if (raw === "") {
            setError(null);
            onChange(null);
            return;
          }
          const next = Number(raw);
          if (Number.isNaN(next)) return;
          if (next > max) {
            setError(`Rot, maximal ${max} %. Für alle gesperrt.`);
            onChange(max);
            return;
          }
          setError(null);
          onChange(next);
        }}
      />
      {error ? (
        <p className="mt-1 text-caption text-status-danger" role="alert">
          {error}
        </p>
      ) : null}
    </div>
  );
}
