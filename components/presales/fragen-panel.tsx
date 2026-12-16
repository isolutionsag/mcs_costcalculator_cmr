import { Link } from "react-router-dom";
import { Button } from "@/components/ui";
import { frageById, type FrageGruppe } from "@/lib/presales/fragen";
import { naechsteFragen, type FrageAntwort, type FrageStatus } from "@/lib/presales/beleg";
import { offeneQuestionnairePunkte } from "@/lib/presales/questionnaire";

const GRUPPEN: FrageGruppe[] = [
  "Firma und Personen",
  "BANT",
  "S10",
  "S20",
  "S30",
];

function statusLabel(status: FrageStatus): string {
  if (status === "beantwortet") return "Im Gespräch";
  if (status === "uebersprungen") return "Übersprungen";
  return "Offen";
}

export function FragenPanel({
  antworten,
  zusammenfassung,
  calculationId,
  stopped,
  busy,
  hinweis,
  onSkip,
  onReset,
  onCrm,
  onRichtpreis,
  onWord,
  onQuestionnaire,
  crmLaeuft,
  richtpreisLaeuft,
  wordLaeuft,
}: {
  antworten: FrageAntwort[];
  zusammenfassung: string | null;
  calculationId: string | null;
  stopped: boolean;
  busy: boolean;
  hinweis: string | null;
  onSkip: (id: string) => void;
  onReset: (id: string) => void;
  onCrm: () => void;
  onRichtpreis: () => void;
  onWord: () => void;
  onQuestionnaire: () => void;
  crmLaeuft: boolean;
  richtpreisLaeuft: boolean;
  wordLaeuft: boolean;
}) {
  const naechste = naechsteFragen(antworten);
  const offen = offeneQuestionnairePunkte(antworten);

  return (
    <div className="flex h-full min-h-0 flex-col gap-4 overflow-y-auto">
      <div>
        <h2 className="text-h2 text-ink">Als Nächstes</h2>
        {naechste.length === 0 ? (
          <p className="mt-2 text-body-sm text-ink-muted">Keine offene Frage.</p>
        ) : (
          <ul className="mt-2 flex flex-col gap-1">
            {naechste.map((item) => (
              <li key={item.id} className="text-body text-ink">
                {frageById(item.id)?.text}
              </li>
            ))}
          </ul>
        )}
      </div>

      {stopped ? (
        <div className="border border-line bg-surface-muted px-4 py-3">
          <h2 className="text-body font-medium text-ink">Zusammenfassung</h2>
          <p className="mt-2 text-body text-ink">
            {zusammenfassung || "Noch keine Zusammenfassung. Sie entsteht nach dem Stop aus der Mitschrift."}
          </p>
          <p className="mt-2 text-body-sm text-ink-muted">
            {offen.length === 0
              ? "Keine offenen Punkte."
              : `${offen.length} offene Punkte.`}
          </p>
        </div>
      ) : null}

      {GRUPPEN.map((gruppe) => {
        const rows = antworten.filter((item) => frageById(item.id)?.gruppe === gruppe);
        return (
          <section key={gruppe}>
            <h2 className="text-body font-medium text-ink">{gruppe}</h2>
            <ul className="mt-2 flex flex-col gap-3">
              {rows.map((item) => {
                const frage = frageById(item.id);
                return (
                  <li key={item.id} className="border-b border-line pb-3">
                    <div className="flex items-start justify-between gap-3">
                      <p className="text-body text-ink">{frage?.text}</p>
                      <span className="shrink-0 text-caption text-ink-muted">
                        {statusLabel(item.status)}
                      </span>
                    </div>
                    {item.status === "beantwortet" && item.text ? (
                      <div className="mt-2">
                        <p className="text-body text-ink">{item.text}</p>
                        {item.beleg ? (
                          <p className="mt-1 text-body-sm text-ink-muted">
                            Beleg: «{item.beleg}»
                          </p>
                        ) : null}
                      </div>
                    ) : null}
                    <div className="mt-2 flex gap-2">
                      {item.status === "offen" ? (
                        <Button
                          type="button"
                          variant="ghost"
                          disabled={busy}
                          onClick={() => onSkip(item.id)}
                        >
                          Überspringen
                        </Button>
                      ) : (
                        <Button
                          type="button"
                          variant="ghost"
                          disabled={busy}
                          onClick={() => onReset(item.id)}
                        >
                          Zurücksetzen
                        </Button>
                      )}
                    </div>
                  </li>
                );
              })}
            </ul>
          </section>
        );
      })}

      {stopped ? (
        <div className="flex flex-col gap-2">
          <h2 className="text-body font-medium text-ink">Freigabe</h2>
          <p className="text-body-sm text-ink-muted">
            Nichts wird ins CRM oder in ein Dokument geschrieben, bevor du es auslöst.
          </p>
          <div className="flex flex-wrap gap-2">
            <Button type="button" variant="secondary" disabled={crmLaeuft} onClick={onCrm}>
              {crmLaeuft ? "Schreiben…" : "Ins CRM schreiben"}
            </Button>
            <Button
              type="button"
              variant="secondary"
              disabled={richtpreisLaeuft}
              onClick={onRichtpreis}
            >
              {richtpreisLaeuft ? "Entwurf…" : "Richtpreis vorbelegen"}
            </Button>
            <Button
              type="button"
              variant="secondary"
              disabled={!calculationId || wordLaeuft}
              onClick={onWord}
            >
              {wordLaeuft ? "Word…" : "Word erzeugen"}
            </Button>
            <Button type="button" variant="secondary" onClick={onQuestionnaire}>
              Questionnaire exportieren
            </Button>
          </div>
          {calculationId ? (
            <Link
              className="text-body text-violet hover:underline"
              to={`/kalkulation/${calculationId}`}
            >
              Entwurf öffnen und anpassen
            </Link>
          ) : null}
          {offen.length > 0 ? (
            <div>
              <h3 className="mt-2 text-body font-medium text-ink">
                Questionnaire, noch nötig
              </h3>
              <ul className="mt-2 list-disc pl-5 text-body text-ink">
                {offen.map((punkt) => (
                  <li key={punkt.id}>
                    {punkt.gruppe}: {punkt.text}
                  </li>
                ))}
              </ul>
            </div>
          ) : (
            <p className="text-body-sm text-ink-muted">
              Der Questionnaire hat keine offenen Fragen mehr.
            </p>
          )}
        </div>
      ) : null}

      {hinweis ? (
        <p className="text-body-sm text-ink" role="status">
          {hinweis}
        </p>
      ) : null}
    </div>
  );
}
