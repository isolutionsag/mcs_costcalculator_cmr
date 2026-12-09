import { Link } from "react-router-dom";
import { SelectField, Switch } from "@/components/ui";
import { useCalculationStore } from "@/lib/store/calculation-store";
import { useStoreHydration } from "@/lib/store/use-hydration";

export function EinstellungenPage() {
  const hydrated = useStoreHydration();
  const settings = useCalculationStore((s) => s.settings);
  const setShowDiscountByDefault = useCalculationStore(
    (s) => s.setShowDiscountByDefault,
  );

  if (!hydrated) {
    return (
      <div className="px-8 py-8">
        <p className="text-body text-ink-muted">Laden…</p>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-xl px-8 py-8">
      <h1 className="text-title text-ink">Einstellungen</h1>
      <p className="mt-2 text-body text-ink-muted">
        Persönliche Vorlieben für den Cost Calculator.
      </p>

      <div className="mt-8 flex flex-col gap-8">
        <SelectField
          id="settings-language"
          label="Sprache"
          value={settings.language}
          options={[
            { value: "de", label: "Deutsch" },
            { value: "en", label: "English", disabled: true },
            { value: "fr", label: "Français", disabled: true },
          ]}
        />

        <Switch
          label="Rabatt-Feld standardmässig anzeigen"
          description="Neue Zeilen zeigen das Rabattfeld sofort."
          checked={settings.showDiscountByDefault}
          onCheckedChange={setShowDiscountByDefault}
        />

        {import.meta.env.DEV ? (
          <Link to="/admin/import" className="text-body text-ink underline">
            Produktkatalog nach Dataverse importieren
          </Link>
        ) : null}
      </div>
    </div>
  );
}
