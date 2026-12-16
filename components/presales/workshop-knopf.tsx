import { useState } from "react";
import { Button } from "@/components/ui";
import { downloadBlob } from "@/lib/export/download";
import { workshopVomAgent } from "@/lib/presales/client";
import type { PresalesFall } from "@/lib/presales/fall";
import { kontextFuerAgent } from "@/lib/presales/schritt-stand";
import {
  felderAusWorkshop,
  werteWorkshopModell,
  workshopAlsMarkdown,
  workshopAusFeldern,
} from "@/lib/presales/workshop-entwurf";

function sichtbarerFehler(err: unknown): string {
  const raw = err instanceof Error ? err.message : "";
  if (!raw || /key|token|secret|authorization|api-key/i.test(raw)) {
    return "Der Workshop konnte nicht vorbereitet werden.";
  }
  return raw;
}

function dateiName(name: string): string {
  const rein = name.replace(/[^\p{L}\p{N}]+/gu, "_").replace(/^_|_$/g, "") || "Opportunity";
  return `Workshop_${rein}.md`;
}

export function WorkshopKnopf({
  fall,
  felder,
  disabled,
  onEntwurf,
}: {
  fall: PresalesFall;
  felder: Record<string, string>;
  disabled: boolean;
  onEntwurf: (felder: Record<string, string>) => void;
}) {
  const [laeuft, setLaeuft] = useState(false);
  const [fehler, setFehler] = useState<string | null>(null);
  const hatText = Object.values(workshopAusFeldern(felder)).some((wert) => wert.trim().length > 0);

  async function vorbereiten() {
    setLaeuft(true);
    setFehler(null);
    try {
      const modell = await workshopVomAgent(kontextFuerAgent(fall));
      onEntwurf(felderAusWorkshop(werteWorkshopModell(modell)));
    } catch (err) {
      setFehler(sichtbarerFehler(err));
    } finally {
      setLaeuft(false);
    }
  }

  function exportieren() {
    const text = workshopAlsMarkdown(workshopAusFeldern(felder));
    downloadBlob(new Blob([text], { type: "text/markdown;charset=utf-8" }), dateiName(fall.opportunityName));
  }

  return (
    <div className="flex flex-col gap-3" data-workshop="vorbereitung">
      <div className="flex flex-wrap gap-3">
        <Button type="button" variant="secondary" disabled={disabled || laeuft} onClick={() => void vorbereiten()}>
          Workshop vom Agent vorbereiten
        </Button>
        <Button type="button" variant="secondary" disabled={disabled || !hatText} onClick={exportieren}>
          Als Markdown exportieren
        </Button>
      </div>
      <p className="text-body-sm text-ink-muted">
        Der Entwurf bleibt in der Opportunity. Er gilt erst nach dem Speichern und wird nicht versendet.
      </p>
      {laeuft ? (
        <p className="text-body-sm text-ink-muted" role="status">
          Der Workshop wird vorbereitet.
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
