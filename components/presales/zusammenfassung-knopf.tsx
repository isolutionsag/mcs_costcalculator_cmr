import { useState } from "react";
import { Button } from "@/components/ui";
import { zusammenfassungVomAgent } from "@/lib/presales/client";
import type { PresalesFall } from "@/lib/presales/fall";
import { kontextFuerAgent, standVon } from "@/lib/presales/schritt-stand";
import {
  werteZusammenfassungModell,
  type ZusammenfassungModell,
} from "@/lib/presales/zusammenfassung-vorschlag";

const feldKlasse =
  "w-full rounded-sm border border-line-strong bg-surface px-3 py-2 text-body text-ink placeholder:text-ink-muted focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet";

function sichtbarerFehler(err: unknown): string {
  const raw = err instanceof Error ? err.message : "";
  if (!raw || /key|token|secret|authorization|api-key/i.test(raw)) {
    return "Die Zusammenfassung konnte nicht aktualisiert werden.";
  }
  return raw;
}

export function ZusammenfassungKnopf({
  fall,
  quelle,
  notizen,
  disabled,
  onSave,
}: {
  fall: PresalesFall;
  quelle: string;
  notizen: string;
  disabled: boolean;
  onSave: (vorschlag: ZusammenfassungModell) => void;
}) {
  const [laeuft, setLaeuft] = useState(false);
  const [fehler, setFehler] = useState<string | null>(null);
  const [vorschlag, setVorschlag] = useState<ZusammenfassungModell | null>(null);
  const [gespeichert, setGespeichert] = useState(false);

  async function aktualisieren() {
    setLaeuft(true);
    setFehler(null);
    setGespeichert(false);
    try {
      const bestehend = standVon(fall, "zusammenfassung").felder.zusammenfassung ?? fall.zusammenfassung ?? "";
      const modell = await zusammenfassungVomAgent({
        kontext: kontextFuerAgent(fall),
        bestehend,
        zusatz: notizen,
        quelle,
      });
      setVorschlag(werteZusammenfassungModell(modell));
    } catch (err) {
      setFehler(sichtbarerFehler(err));
    } finally {
      setLaeuft(false);
    }
  }

  return (
    <div className="flex flex-col gap-3 border-t border-line pt-6">
      <Button
        type="button"
        variant="secondary"
        disabled={disabled || laeuft}
        onClick={() => void aktualisieren()}
      >
        Zusammenfassung aktualisieren
      </Button>
      <p className="text-body-sm text-ink-muted">
        Der Vorschlag ergänzt Schritt 2. Er gilt erst nach dem Speichern und wird nicht versendet.
      </p>
      {laeuft ? (
        <p className="text-body-sm text-ink-muted" role="status">
          Die Zusammenfassung wird ergänzt.
        </p>
      ) : null}
      {fehler ? (
        <p className="text-body text-status-danger" role="alert">
          {fehler}
        </p>
      ) : null}
      {vorschlag ? (
        <div className="flex flex-col gap-3" data-zusammenfassung="vorschlag">
          <label className="flex flex-col gap-1" htmlFor="zusammenfassung-vorschlag">
            <span className="text-body-sm font-medium text-ink">Zusammenfassung</span>
            <textarea
              id="zusammenfassung-vorschlag"
              className={`${feldKlasse} min-h-24 resize-y`}
              value={vorschlag.zusammenfassung}
              onChange={(event) =>
                setVorschlag((prev) =>
                  prev ? { ...prev, zusammenfassung: event.target.value } : prev,
                )
              }
            />
          </label>
          <label className="flex flex-col gap-1" htmlFor="zusammenfassung-offen">
            <span className="text-body-sm font-medium text-ink">Offene Fragen</span>
            <textarea
              id="zusammenfassung-offen"
              className={`${feldKlasse} min-h-24 resize-y`}
              value={vorschlag.offeneFragen}
              onChange={(event) =>
                setVorschlag((prev) =>
                  prev ? { ...prev, offeneFragen: event.target.value } : prev,
                )
              }
            />
          </label>
          <div className="flex flex-wrap items-center gap-3">
            <Button
              type="button"
              disabled={disabled}
              onClick={() => {
                onSave(vorschlag);
                setGespeichert(true);
              }}
            >
              Speichern
            </Button>
            {gespeichert ? (
              <p className="text-body text-ink" role="status">
                Zusammenfassung gespeichert.
              </p>
            ) : null}
          </div>
        </div>
      ) : null}
    </div>
  );
}
