import { useState } from "react";
import { Button } from "@/components/ui";
import { downloadBlob } from "@/lib/export/download";
import { questionnaireVomAgent } from "@/lib/presales/client";
import type { PresalesFall } from "@/lib/presales/fall";
import { QUESTIONNAIRE_HINWEIS } from "@/lib/presales/questionnaire-fragen";
import {
  FRAGE_ZUSTAENDE,
  HERKUNFT_CALL,
  felderAusQuestionnaire,
  questionnaireXlsxBlob,
  werteQuestionnaireModell,
  zeilenAusFeldern,
  zustandLabel,
  type FrageZustand,
  type QuestionnaireZeile,
} from "@/lib/presales/questionnaire-vorbereitung";
import { kontextFuerAgent } from "@/lib/presales/schritt-stand";

const feldKlasse =
  "w-full rounded-sm border border-line-strong bg-surface px-3 py-2 text-body text-ink placeholder:text-ink-muted focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet";

function sichtbarerFehler(err: unknown): string {
  const raw = err instanceof Error ? err.message : "";
  if (!raw || /key|token|secret|authorization|api-key/i.test(raw)) {
    return "Das Questionnaire konnte nicht vorbereitet werden.";
  }
  return raw;
}

function dateiName(name: string): string {
  const rein = name.replace(/[^\p{L}\p{N}]+/gu, "_").replace(/^_|_$/g, "") || "Opportunity";
  return `Questionnaire_${rein}.xlsx`;
}

export function QuestionnaireKnopf({
  fall,
  disabled,
  onSave,
}: {
  fall: PresalesFall;
  disabled: boolean;
  onSave: (felder: Record<string, string>) => void;
}) {
  const [laeuft, setLaeuft] = useState(false);
  const [fehler, setFehler] = useState<string | null>(null);
  const [gespeichert, setGespeichert] = useState(false);
  const [zeilen, setZeilen] = useState<QuestionnaireZeile[] | null>(() =>
    zeilenAusFeldern(fall.schritte?.questionnaire?.felder),
  );

  async function vorbereiten() {
    setLaeuft(true);
    setFehler(null);
    setGespeichert(false);
    try {
      const kontext = kontextFuerAgent(fall);
      const modell = await questionnaireVomAgent(kontext);
      setZeilen(werteQuestionnaireModell(modell, undefined, kontext));
    } catch (err) {
      setFehler(sichtbarerFehler(err));
    } finally {
      setLaeuft(false);
    }
  }

  function setze(id: string, patch: Partial<QuestionnaireZeile>) {
    setGespeichert(false);
    setZeilen((prev) =>
      prev?.map((zeile) => {
        if (zeile.id !== id) return zeile;
        const next = { ...zeile, ...patch };
        if (next.zustand === "nicht-relevant" || next.zustand === "offen") next.antwort = "";
        next.herkunft =
          next.zustand === "vorausgefuellt" && next.antwort.trim() ? HERKUNFT_CALL : "";
        return next;
      }) ?? prev,
    );
  }

  async function exportieren() {
    if (!zeilen) return;
    const blob = await questionnaireXlsxBlob(zeilen);
    downloadBlob(blob, dateiName(fall.opportunityName));
  }

  const bereiche = zeilen
    ? [...new Set(zeilen.map((zeile) => zeile.bereich))]
    : [];

  return (
    <div className="flex flex-col gap-4">
      <Button type="button" variant="secondary" disabled={disabled || laeuft} onClick={() => void vorbereiten()}>
        Questionnaire vom Agent vorbereiten
      </Button>
      <p className="text-body-sm text-ink-muted">
        Die Vorschau bleibt in der Opportunity. Es wird nichts an den Kunden versendet. Speichern setzt den Schritt auf vorbereitet.
      </p>
      <p className="text-body-sm text-ink-muted">{QUESTIONNAIRE_HINWEIS}</p>
      {laeuft ? (
        <p className="text-body-sm text-ink-muted" role="status">
          Das Questionnaire wird vorbereitet.
        </p>
      ) : null}
      {fehler ? (
        <p className="text-body text-status-danger" role="alert">
          {fehler}
        </p>
      ) : null}
      {zeilen ? (
        <div className="flex flex-col gap-6" data-questionnaire="vorschau">
          {bereiche.map((bereich) => (
            <section key={bereich} className="flex flex-col gap-4">
              <h3 className="text-body font-medium text-ink">{bereich}</h3>
              {zeilen
                .filter((zeile) => zeile.bereich === bereich)
                .map((zeile) => (
                  <article
                    key={zeile.id}
                    className="flex flex-col gap-3 border border-line bg-surface-muted px-4 py-3"
                    data-frage-id={zeile.id}
                    data-zustand={zeile.zustand}
                  >
                    <p className="text-body text-ink">{zeile.frage}</p>
                    {zeile.herkunft ? (
                      <p className="text-body-sm text-ink-muted" data-herkunft={zeile.id}>
                        {zeile.herkunft}
                      </p>
                    ) : null}
                    <div className="flex flex-wrap gap-2" role="group" aria-label={`Zustand ${zeile.frage}`}>
                      {FRAGE_ZUSTAENDE.map((zustand) => (
                        <Button
                          key={zustand}
                          type="button"
                          variant={zeile.zustand === zustand ? "primary" : "secondary"}
                          disabled={disabled}
                          onClick={() => setze(zeile.id, { zustand: zustand as FrageZustand })}
                        >
                          {zustandLabel(zustand)}
                        </Button>
                      ))}
                    </div>
                    <label className="flex flex-col gap-1" htmlFor={`formulierung-${zeile.id}`}>
                      <span className="text-body-sm font-medium text-ink">Formulierung</span>
                      <textarea
                        id={`formulierung-${zeile.id}`}
                        className={`${feldKlasse} min-h-20 resize-y`}
                        value={zeile.formulierung}
                        disabled={disabled}
                        onChange={(event) => setze(zeile.id, { formulierung: event.target.value })}
                      />
                    </label>
                    {zeile.zustand === "vorausgefuellt" ? (
                      <label className="flex flex-col gap-1" htmlFor={`antwort-${zeile.id}`}>
                        <span className="text-body-sm font-medium text-ink">Antwort</span>
                        <textarea
                          id={`antwort-${zeile.id}`}
                          className={`${feldKlasse} min-h-20 resize-y`}
                          value={zeile.antwort}
                          disabled={disabled}
                          onChange={(event) => setze(zeile.id, { antwort: event.target.value })}
                        />
                      </label>
                    ) : null}
                  </article>
                ))}
            </section>
          ))}
          <div className="flex flex-wrap items-center gap-3">
            <Button
              type="button"
              disabled={disabled}
              onClick={() => {
                const felder = felderAusQuestionnaire(zeilen);
                const gespeichert = zeilenAusFeldern(felder);
                if (gespeichert) setZeilen(gespeichert);
                onSave(felder);
                setGespeichert(true);
              }}
            >
              Speichern
            </Button>
            <Button type="button" variant="secondary" disabled={disabled} onClick={() => void exportieren()}>
              Als Excel exportieren
            </Button>
            {gespeichert ? (
              <p className="text-body text-ink" role="status" data-questionnaire="gespeichert">
                Questionnaire gespeichert.
              </p>
            ) : null}
          </div>
        </div>
      ) : null}
    </div>
  );
}
