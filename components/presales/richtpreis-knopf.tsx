import { useState } from "react";
import { Button } from "@/components/ui";
import { entwurfVomAgent } from "@/lib/presales/client";
import type { PresalesFall } from "@/lib/presales/fall";
import { PREISBASIS } from "@/lib/presales/preisbasis";
import { entwurfAusModell, felderAusEntwurf } from "@/lib/presales/richtpreis-entwurf";
import { kontextFuerAgent } from "@/lib/presales/schritt-stand";

function sichtbarerFehler(err: unknown): string {
  const raw = err instanceof Error ? err.message : "";
  if (!raw || /key|token|secret|authorization|api-key/i.test(raw)) {
    return "Der Entwurf konnte nicht erstellt werden.";
  }
  return raw;
}

export function RichtpreisKnopf({
  fall,
  disabled,
  onEntwurf,
}: {
  fall: PresalesFall;
  disabled: boolean;
  onEntwurf: (felder: Record<string, string>) => void;
}) {
  const [laeuft, setLaeuft] = useState(false);
  const [fehler, setFehler] = useState<string | null>(null);

  async function erstellen() {
    setLaeuft(true);
    setFehler(null);
    try {
      const modell = await entwurfVomAgent(kontextFuerAgent(fall));
      onEntwurf(felderAusEntwurf(entwurfAusModell(modell, PREISBASIS)));
    } catch (err) {
      setFehler(sichtbarerFehler(err));
    } finally {
      setLaeuft(false);
    }
  }

  return (
    <div className="flex flex-col gap-2">
      <Button type="button" variant="secondary" disabled={disabled || laeuft} onClick={() => void erstellen()}>
        Angebot vom Agent erstellen
      </Button>
      <p className="text-body-sm text-ink-muted">
        Der Entwurf bleibt in der Opportunity. Es wird nichts an den Kunden versendet.
      </p>
      {laeuft ? (
        <p className="text-body-sm text-ink-muted" role="status">
          Der Entwurf wird erstellt.
        </p>
      ) : null}
      {fehler ? (
        <p className="text-body text-status-danger" role="alert">
          {fehler}
        </p>
      ) : null}
    </div>
  );
}
