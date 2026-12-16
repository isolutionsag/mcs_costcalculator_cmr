import { useState } from "react";
import { QuestionnaireKnopf } from "@/components/presales/questionnaire-knopf";
import { RichtpreisKnopf } from "@/components/presales/richtpreis-knopf";
import { WorkshopKnopf } from "@/components/presales/workshop-knopf";
import { ZusammenfassungKnopf } from "@/components/presales/zusammenfassung-knopf";
import { Button } from "@/components/ui";
import type { PresalesFall } from "@/lib/presales/fall";
import type { ZusammenfassungModell } from "@/lib/presales/zusammenfassung-vorschlag";
import { frageById } from "@/lib/presales/fragen";
import { schrittById, type ProzessSchritt } from "@/lib/presales/prozess-schritte";
import {
  bereitsErfasst,
  standVon,
  statusAnzeigen,
  statusLabel,
} from "@/lib/presales/schritt-stand";

const feldKlasse =
  "w-full rounded-sm border border-line-strong bg-surface px-3 py-2 text-body text-ink placeholder:text-ink-muted transition-colors hover:bg-surface-muted disabled:cursor-not-allowed disabled:bg-surface-sunken disabled:text-ink-muted focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet";

export function SchrittBereich({
  fall,
  schritt,
  onSave,
  onComplete,
  onDecision,
  onSkip,
  onReopen,
  onUpdateSummary,
  zeigeBereitsErfasst = true,
  titel,
  feldIds,
  spalten = false,
  grosseFelder = false,
}: {
  fall: PresalesFall;
  schritt: ProzessSchritt;
  onSave: (felder: Record<string, string>) => void;
  onComplete: (felder: Record<string, string>) => void;
  onDecision: (wert: "ja" | "nein", felder: Record<string, string>) => void;
  onSkip: () => void;
  onReopen: () => void;
  onUpdateSummary?: (vorschlag: ZusammenfassungModell) => void;
  zeigeBereitsErfasst?: boolean;
  titel?: string;
  feldIds?: string[];
  /** Fragengruppen nebeneinander, etwa auf der Kundenseite. */
  spalten?: boolean;
  /** Höhere Textfelder, etwa die Meeting-Notizen. */
  grosseFelder?: boolean;
}) {
  const stand = standVon(fall, schritt.id);
  const [felder, setFelder] = useState<Record<string, string>>({ ...stand.felder });
  const [entwurfBereit, setEntwurfBereit] = useState(false);
  const status = statusAnzeigen(fall, schritt);
  const durch = stand.uebersprungenDurch
    ? schrittById(stand.uebersprungenDurch)
    : undefined;
  const gesperrt =
    Boolean(fall.geschlossen && schritt.id !== "entscheid-weiter") ||
    stand.status === "uebersprungen";
  const zeigtFeld = (id: string) => !feldIds || feldIds.includes(id);
  const freieFelder = schritt.felder.filter(
    (feld) => !feld.frageId && schritt.id !== "questionnaire" && zeigtFeld(feld.id),
  );
  const fragenFelder = schritt.felder.filter((feld) => feld.frageId && zeigtFeld(feld.id));
  const [antworten, setAntworten] = useState<Record<string, string>>(() =>
    Object.fromEntries(
      fragenFelder.map((feld) => [
        feld.id,
        fall.antworten.find((antwort) => antwort.id === feld.id)?.text ?? "",
      ]),
    ),
  );
  const bekannt = bereitsErfasst(fall, schritt.nummer);
  const werteZumSpeichern = { ...felder, ...antworten };
  const fragenGruppen: Array<{ name: string; felder: Array<{ id: string; label: string }> }> = [];
  for (const feld of fragenFelder) {
    const name = frageById(feld.id)?.gruppe ?? "";
    const letzte = fragenGruppen[fragenGruppen.length - 1];
    if (!letzte || letzte.name !== name) {
      fragenGruppen.push({ name, felder: [] });
    }
    fragenGruppen[fragenGruppen.length - 1]?.felder.push({ id: feld.id, label: feld.label });
  }
  const textHoehe = grosseFelder ? "min-h-48" : "min-h-24";

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h2 className="text-h2 text-ink">{titel ?? schritt.name}</h2>
        <p className="mt-1 text-body-sm text-ink-muted">
          {schritt.rolle} · {statusLabel(status)}
        </p>
      </div>

      {durch ? (
        <p className="text-body text-ink" role="status">
          Übersprungen, weil «{durch.name}» mit Nein beantwortet wurde.
        </p>
      ) : null}

      {zeigeBereitsErfasst && bekannt.length > 0 ? (
        <section className="border border-line bg-surface-muted px-4 py-3">
          <h3 className="text-body font-medium text-ink">Bereits erfasst</h3>
          <ul className="mt-2 flex flex-col gap-2">
            {bekannt.map((punkt) => (
              <li key={`${punkt.schritt}-${punkt.label}`} className="text-body text-ink">
                <span className="text-ink-muted">{punkt.schritt}: </span>
                <span className="font-medium">{punkt.label}</span>
                <span className="mt-0.5 block text-body-sm">{punkt.wert}</span>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      {schritt.id === "richtpreis" ? (
        <RichtpreisKnopf
          fall={fall}
          disabled={gesperrt}
          onEntwurf={(werte) => {
            setFelder((prev) => ({ ...prev, ...werte }));
            setEntwurfBereit(true);
          }}
        />
      ) : null}
      {schritt.id === "questionnaire" && !gesperrt ? (
        <QuestionnaireKnopf
          fall={fall}
          disabled={gesperrt}
          onSave={(werte) => {
            setFelder(werte);
            onComplete(werte);
          }}
        />
      ) : null}
      {schritt.id === "workshop" && !gesperrt ? (
        <WorkshopKnopf
          fall={fall}
          felder={felder}
          disabled={gesperrt}
          onEntwurf={(werte) => {
            setFelder((prev) => ({ ...prev, ...werte }));
            setEntwurfBereit(true);
          }}
        />
      ) : null}
      {entwurfBereit ? (
        <p className="text-body-sm text-ink-muted">
          Bearbeite den Entwurf. Speichern setzt den Schritt auf erledigt.
        </p>
      ) : null}

      {schritt.art === "entscheidung" ? (
        <div className="flex flex-wrap gap-3">
          <Button
            type="button"
            variant={stand.entscheidung === "ja" ? "primary" : "secondary"}
            disabled={gesperrt && schritt.id !== "entscheid-weiter"}
            onClick={() => onDecision("ja", felder)}
          >
            Ja
          </Button>
          <Button
            type="button"
            variant={stand.entscheidung === "nein" ? "primary" : "secondary"}
            disabled={gesperrt && schritt.id !== "entscheid-weiter"}
            onClick={() => onDecision("nein", felder)}
          >
            Nein
          </Button>
        </div>
      ) : null}

      {fragenGruppen.length > 0 ? (
        <div className={spalten ? "grid gap-8 lg:grid-cols-2" : "flex flex-col gap-6"}>
          {fragenGruppen.map((gruppe) => (
            <section key={gruppe.name || "fragen"} className="flex flex-col gap-4">
              {gruppe.name ? (
                <h3 className="text-body font-medium text-ink">{gruppe.name}</h3>
              ) : null}
              {gruppe.felder.map((feld) => (
                <label key={feld.id} className="flex flex-col gap-1">
                  <span className="text-body-sm font-medium text-ink">{feld.label}</span>
                  <textarea
                    className={`${feldKlasse} min-h-16 resize-y`}
                    value={antworten[feld.id] ?? ""}
                    disabled={gesperrt}
                    onChange={(event) =>
                      setAntworten((prev) => ({ ...prev, [feld.id]: event.target.value }))
                    }
                  />
                </label>
              ))}
            </section>
          ))}
        </div>
      ) : null}

      {freieFelder.map((feld) => (
        <label key={feld.id} className="flex flex-col gap-1">
          <span className="text-body-sm font-medium text-ink">{feld.label}</span>
          {feld.art === "lang" ? (
            <textarea
              className={`${feldKlasse} ${textHoehe} resize-y`}
              value={felder[feld.id] ?? ""}
              disabled={gesperrt}
              onChange={(event) =>
                setFelder((prev) => ({ ...prev, [feld.id]: event.target.value }))
              }
            />
          ) : (
            <input
              className={`${feldKlasse} min-control`}
              value={felder[feld.id] ?? ""}
              disabled={gesperrt}
              onChange={(event) =>
                setFelder((prev) => ({ ...prev, [feld.id]: event.target.value }))
              }
            />
          )}
        </label>
      ))}

      {(freieFelder.length > 0 || fragenFelder.length > 0) && schritt.art !== "entscheidung" ? (
        <div className="flex flex-wrap gap-3">
          <Button
            type="button"
            disabled={gesperrt}
            onClick={() =>
              (schritt.id === "richtpreis" || schritt.id === "workshop") && entwurfBereit
                ? onComplete(werteZumSpeichern)
                : onSave(werteZumSpeichern)
            }
          >
            Speichern
          </Button>
          <Button
            type="button"
            variant="secondary"
            disabled={gesperrt}
            onClick={() => onComplete(werteZumSpeichern)}
          >
            Erledigt
          </Button>
        </div>
      ) : null}

      {schritt.art === "entscheidung" && freieFelder.length > 0 ? (
        <Button
          type="button"
          variant="secondary"
          disabled={gesperrt && schritt.id !== "entscheid-weiter"}
          onClick={() =>
            stand.entscheidung ? onDecision(stand.entscheidung, felder) : onSave(felder)
          }
        >
          Begründung speichern
        </Button>
      ) : null}

      {schritt.art === "optional" && !gesperrt ? (
        <Button type="button" variant="ghost" onClick={onSkip}>
          Überspringen
        </Button>
      ) : null}
      {(schritt.id === "follow-up" || schritt.id === "envisioning") &&
      stand.felder.notizen?.trim() &&
      onUpdateSummary ? (
        <ZusammenfassungKnopf
          fall={fall}
          quelle={schritt.name}
          notizen={stand.felder.notizen}
          disabled={gesperrt}
          onSave={onUpdateSummary}
        />
      ) : null}
      {schritt.art === "optional" && stand.status === "uebersprungen" && !durch ? (
        <Button type="button" variant="secondary" onClick={onReopen}>
          Wieder öffnen
        </Button>
      ) : null}
    </div>
  );
}
