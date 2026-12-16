import { useEffect, useRef, useState } from "react";
import { Mic } from "lucide-react";
import { Button } from "@/components/ui";
import { ICON_STROKE } from "@/lib/icons";
import type { CrmOpportunity } from "@/lib/data/crm";
import {
  ausgangslage,
  bekannteFuerModell,
  callFaellig,
  uebernehmeCallVorschlag,
  vereineAuswertung,
  vorschlagAusAuswertung,
  werteModellAntwort,
  type BantKachel,
  type CallAuswertung,
  type CallVorschlag,
  type VorschlagFeld,
} from "@/lib/presales/call-auswertung";
import { werteDiscoveryCall } from "@/lib/presales/client";
import { getFall, neuerFall, saveFall, type PresalesFall } from "@/lib/presales/fall";
import { standVon } from "@/lib/presales/schritt-stand";

const feldKlasse =
  "w-full rounded-sm border border-line-strong bg-surface px-3 py-2 text-body text-ink placeholder:text-ink-muted transition-colors hover:bg-surface-muted focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet";

interface SpeechAlternative {
  transcript: string;
}

interface SpeechResult {
  isFinal: boolean;
  0: SpeechAlternative;
}

interface SpeechResultEvent {
  results: ArrayLike<SpeechResult>;
}

interface SpeechRecognitionLike extends EventTarget {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  start: () => void;
  stop: () => void;
  abort: () => void;
  onresult: ((event: SpeechResultEvent) => void) | null;
  onerror: ((event: { error: string }) => void) | null;
  onend: (() => void) | null;
}

type SpeechCtor = new () => SpeechRecognitionLike;

function erkenner(): SpeechCtor | null {
  if (typeof window === "undefined") return null;
  const host = window as Window & {
    SpeechRecognition?: SpeechCtor;
    webkitSpeechRecognition?: SpeechCtor;
  };
  return host.SpeechRecognition ?? host.webkitSpeechRecognition ?? null;
}

function sichtbarerFehler(err: unknown): string {
  const raw = err instanceof Error ? err.message : "";
  if (!raw || /key|token|secret|authorization|api-key/i.test(raw)) {
    return "Die Auswertung ist fehlgeschlagen.";
  }
  return raw;
}

function fallFuer(opportunity: CrmOpportunity, vorhanden: PresalesFall | null): PresalesFall {
  return (
    vorhanden ??
    neuerFall({
      id: opportunity.id,
      opportunityName: opportunity.name,
      customer: opportunity.customer,
      accountId: opportunity.accountId,
    })
  );
}

function bestehendAus(fall: PresalesFall) {
  const schritt2 = standVon(fall, "zusammenfassung").felder;
  return {
    notizen: standVon(fall, "discovery").felder.notizen ?? "",
    zusammenfassung: schritt2.zusammenfassung ?? fall.zusammenfassung ?? "",
    offeneFragen: schritt2["offene-fragen"] ?? "",
  };
}

export function DiscoveryCall({
  opportunity,
  fall,
}: {
  opportunity: CrmOpportunity;
  fall: PresalesFall | null;
}) {
  const anfang = fallFuer(opportunity, fall);
  const [transcript, setTranscript] = useState("");
  const [satz, setSatz] = useState("");
  const [laeuft, setLaeuft] = useState(false);
  const [wertet, setWertet] = useState(false);
  const [fehler, setFehler] = useState<string | null>(null);
  const [auswertung, setAuswertung] = useState<CallAuswertung>(() =>
    ausgangslage(anfang.antworten),
  );
  const [vorschlag, setVorschlag] = useState<CallVorschlag | null>(null);
  const [gespeichert, setGespeichert] = useState<string | null>(null);

  const fallRef = useRef(anfang);
  const davorRef = useRef("");
  const sessionRef = useRef("");
  const interimRef = useRef("");
  const laeuftRef = useRef(false);
  const erkennerRef = useRef<SpeechRecognitionLike | null>(null);
  const laufendRef = useRef(false);
  const nachholenRef = useRef<boolean | null>(null);
  const letzteTextRef = useRef("");
  const letztePruefungRef = useRef<number | null>(null);
  const auswertungRef = useRef(auswertung);
  const pruefeRef = useRef<(abschluss: boolean, aeusserung: boolean) => Promise<void>>(
    async () => undefined,
  );

  function zeige(text: string) {
    setTranscript(text);
  }

  function gesamt(): string {
    return [davorRef.current, sessionRef.current, interimRef.current]
      .map((teil) => teil.trim())
      .filter(Boolean)
      .join("\n");
  }

  useEffect(() => {
    auswertungRef.current = auswertung;
  }, [auswertung]);

  useEffect(() => {
    pruefeRef.current = async (abschluss: boolean, aeusserung: boolean) => {
      const text = gesamt().trim();
      const faellig = callFaellig({
        jetzt: Date.now(),
        letztePruefung: letztePruefungRef.current,
        geaendert: text.length > 0 && text !== letzteTextRef.current,
        aeusserung,
      });
      if (!text || (!abschluss && !faellig)) return;
      if (laufendRef.current) {
        nachholenRef.current = nachholenRef.current === true || abschluss;
        return;
      }
      laufendRef.current = true;
      setWertet(true);
      try {
        const roh = await werteDiscoveryCall({
          transcript: text,
          bekannt: bekannteFuerModell(fallRef.current),
          abschluss,
        });
        const next = vereineAuswertung(
          auswertungRef.current,
          werteModellAntwort(roh, {
            transcript: text,
            bekannt: fallRef.current.antworten,
          }),
        );
        auswertungRef.current = next;
        setAuswertung(next);
        letzteTextRef.current = text;
        letztePruefungRef.current = Date.now();
        setFehler(null);
        if (abschluss) {
          setVorschlag(
            vorschlagAusAuswertung(next, fallRef.current.antworten, bestehendAus(fallRef.current)),
          );
        }
      } catch (err) {
        setFehler(sichtbarerFehler(err));
      } finally {
        laufendRef.current = false;
        setWertet(false);
        if (nachholenRef.current != null) {
          const nochmal = nachholenRef.current;
          nachholenRef.current = null;
          void pruefeRef.current(nochmal, true);
        }
      }
    };
  });

  useEffect(() => {
    if (!laeuft) return;
    const timer = window.setInterval(() => {
      void pruefeRef.current(false, false);
    }, 5_000);
    return () => window.clearInterval(timer);
  }, [laeuft]);

  useEffect(() => {
    return () => {
      laeuftRef.current = false;
      erkennerRef.current?.abort();
    };
  }, []);

  function starteCall() {
    setGespeichert(null);
    setFehler(null);
    const Ctor = erkenner();
    if (!Ctor) {
      setFehler("Dieses Fenster hat keine Spracherkennung. Nutze das Textfeld.");
      return;
    }
    const rec = new Ctor();
    rec.lang = "de-CH";
    rec.continuous = true;
    rec.interimResults = true;
    rec.onresult = (event) => {
      let fertig = "";
      let zwischen = "";
      for (let index = 0; index < event.results.length; index += 1) {
        const result = event.results[index];
        const text = result[0]?.transcript ?? "";
        if (result.isFinal) fertig += `${text} `;
        else zwischen += text;
      }
      const vorher = sessionRef.current;
      sessionRef.current = fertig.trim();
      interimRef.current = zwischen.trim();
      zeige(gesamt());
      if (fertig.trim() && fertig.trim() !== vorher) void pruefeRef.current(false, true);
    };
    rec.onerror = (event) => {
      if (event.error === "no-speech" || event.error === "aborted") return;
      laeuftRef.current = false;
      setLaeuft(false);
      setFehler(
        event.error === "not-allowed"
          ? "Das Mikrofon ist blockiert. Nutze das Textfeld."
          : "Die Spracherkennung ist abgebrochen. Nutze das Textfeld.",
      );
    };
    rec.onend = () => {
      if (sessionRef.current.trim()) {
        davorRef.current = [davorRef.current, sessionRef.current].filter(Boolean).join("\n");
        sessionRef.current = "";
        interimRef.current = "";
        zeige(gesamt());
      }
      if (!laeuftRef.current) return;
      try {
        rec.start();
      } catch {
        laeuftRef.current = false;
        setLaeuft(false);
      }
    };
    erkennerRef.current = rec;
    laeuftRef.current = true;
    letztePruefungRef.current = Date.now();
    setLaeuft(true);
    try {
      rec.start();
    } catch {
      laeuftRef.current = false;
      setLaeuft(false);
      setFehler("Das Mikrofon konnte nicht gestartet werden. Nutze das Textfeld.");
    }
  }

  function beendeCall() {
    laeuftRef.current = false;
    setLaeuft(false);
    erkennerRef.current?.stop();
    if (sessionRef.current.trim()) {
      davorRef.current = [davorRef.current, sessionRef.current].filter(Boolean).join("\n");
      sessionRef.current = "";
      interimRef.current = "";
      zeige(gesamt());
    }
    void pruefeRef.current(true, true);
  }

  function satzUebernehmen() {
    const text = satz.trim();
    if (!text) return;
    davorRef.current = [davorRef.current, sessionRef.current, text].filter(Boolean).join("\n");
    sessionRef.current = "";
    interimRef.current = "";
    setSatz("");
    zeige(gesamt());
    void pruefeRef.current(false, true);
  }

  function setzeFeld(id: string, wert: string) {
    setVorschlag((prev) =>
      prev
        ? {
            ...prev,
            felder: prev.felder.map((feld) => (feld.id === id ? { ...feld, wert } : feld)),
          }
        : prev,
    );
  }

  function speichern() {
    if (!vorschlag) return;
    const basis = getFall(opportunity.id) ?? fallRef.current;
    const next = uebernehmeCallVorschlag(basis, vorschlag, gesamt());
    saveFall(next);
    fallRef.current = next;
    const schritt2 = next.schritte?.zusammenfassung?.status === "erledigt";
    setGespeichert(
      schritt2
        ? "Gespeichert. Schritt 1 und Schritt 2 sind erledigt."
        : "Gespeichert. Schritt 1 ist erledigt.",
    );
  }

  const gruppen = vorschlag
    ? vorschlag.felder.reduce<VorschlagFeld[][]>((acc, feld) => {
        const letzte = acc[acc.length - 1];
        if (!letzte || letzte[0]?.gruppe !== feld.gruppe) acc.push([feld]);
        else letzte.push(feld);
        return acc;
      }, [])
    : [];

  return (
    <div className="flex flex-col gap-6 px-8 py-6">
      {laeuft ? (
        <div
          role="status"
          className="flex items-center gap-3 rounded-sm border border-line bg-surface-sunken px-4 py-3 text-body font-medium text-ink"
        >
          <span className="size-2.5 animate-pulse rounded-full bg-status-danger" />
          Call läuft
        </div>
      ) : (
        <p className="text-body text-ink">
          Informiere den Kunden über die Aufnahme, bevor du den Call startest. Verarbeitet wird
          nur das Transkript, kein Audio.
        </p>
      )}

      <div className="flex flex-wrap gap-3">
        {laeuft ? (
          <Button type="button" onClick={beendeCall}>
            Call beenden
          </Button>
        ) : (
          <Button type="button" iconLeft={<Mic strokeWidth={ICON_STROKE} />} onClick={starteCall}>
            Call starten
          </Button>
        )}
        {!laeuft && transcript.trim() ? (
          <Button type="button" variant="secondary" onClick={beendeCall} disabled={wertet}>
            Call beenden
          </Button>
        ) : null}
      </div>

      <form
        className="flex flex-col gap-2"
        onSubmit={(event) => {
          event.preventDefault();
          satzUebernehmen();
        }}
      >
        <label htmlFor="call-satz" className="text-body-sm font-medium text-ink">
          Transkript von Hand
        </label>
        <textarea
          id="call-satz"
          className={`${feldKlasse} min-h-20 resize-y`}
          value={satz}
          placeholder="Satz einfügen oder nacheinander eingeben"
          onChange={(event) => setSatz(event.target.value)}
        />
        <div>
          <Button type="submit" variant="secondary" disabled={!satz.trim() || wertet}>
            Satz übernehmen
          </Button>
        </div>
      </form>

      {fehler ? (
        <p className="text-body text-status-danger" role="alert">
          {fehler}
        </p>
      ) : null}
      {wertet ? (
        <p className="text-body-sm text-ink-muted" role="status">
          Der Call wird ausgewertet.
        </p>
      ) : null}

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1.4fr)_minmax(16rem,0.8fr)]">
        <section>
          <h2 className="text-h2 text-ink">Transkript</h2>
          <pre
            data-transkript="call"
            className="mt-3 min-h-40 whitespace-pre-wrap rounded-sm border border-line bg-surface px-4 py-3 text-body text-ink"
          >
            {transcript || "Noch kein Transkript."}
          </pre>
        </section>
        <section>
          <h2 className="text-h2 text-ink">Offene Fragen</h2>
          {auswertung.offen.length === 0 ? (
            <p className="mt-3 text-body text-ink-muted">Keine offene Frage.</p>
          ) : (
            <ul data-offene-fragen="call" className="mt-3 flex max-h-96 flex-col gap-2 overflow-y-auto">
              {auswertung.offen.map((frage) => (
                <li key={frage.id} data-frage-id={frage.id} className="text-body text-ink">
                  {frage.text}
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      <section aria-label="BANT">
        <h2 className="text-h2 text-ink">BANT</h2>
        <div className="mt-3 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {auswertung.bant.map((kachel) => (
            <BantKachelView key={kachel.key} kachel={kachel} />
          ))}
        </div>
      </section>

      {vorschlag ? (
        <section className="flex flex-col gap-6 border-t border-line pt-6" data-call="vorschlag">
          <div>
            <h2 className="text-h2 text-ink">Vorschlag</h2>
            <p className="mt-1 text-body-sm text-ink-muted">
              Bearbeite die Felder und speichere sie an der Opportunity.
            </p>
          </div>
          {gruppen.map((gruppe) => (
            <div key={gruppe[0].gruppe} className="flex flex-col gap-3">
              <h3 className="text-body font-medium text-ink">
                {gruppe[0].gruppe === "Notizen" ? "Schritt 1 · Notizen" : `Schritt 1 · ${gruppe[0].gruppe}`}
              </h3>
              {gruppe.map((feld) => (
                <label key={feld.id} className="flex flex-col gap-1">
                  <span className="text-body-sm font-medium text-ink">{feld.label}</span>
                  <textarea
                    className={`${feldKlasse} ${feld.wert ? "min-h-16" : "min-h-10"} resize-y`}
                    value={feld.wert}
                    onChange={(event) => setzeFeld(feld.id, event.target.value)}
                  />
                </label>
              ))}
            </div>
          ))}
          <div className="flex flex-col gap-3">
            <h3 className="text-body font-medium text-ink">Schritt 2 · Zusammenfassung des Calls</h3>
            <label className="flex flex-col gap-1" htmlFor="call-zusammenfassung">
              <span className="text-body-sm font-medium text-ink">Zusammenfassung</span>
              <textarea
                id="call-zusammenfassung"
                className={`${feldKlasse} min-h-24 resize-y`}
                value={vorschlag.zusammenfassung}
                onChange={(event) =>
                  setVorschlag((prev) =>
                    prev ? { ...prev, zusammenfassung: event.target.value } : prev,
                  )
                }
              />
            </label>
            <label className="flex flex-col gap-1" htmlFor="call-offene-fragen">
              <span className="text-body-sm font-medium text-ink">Offene Fragen</span>
              <textarea
                id="call-offene-fragen"
                className={`${feldKlasse} min-h-24 resize-y`}
                value={vorschlag.offeneFragen}
                onChange={(event) =>
                  setVorschlag((prev) =>
                    prev ? { ...prev, offeneFragen: event.target.value } : prev,
                  )
                }
              />
            </label>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <Button type="button" onClick={speichern}>
              Speichern
            </Button>
            {gespeichert ? (
              <p className="text-body text-ink" role="status" data-call="gespeichert">
                {gespeichert}
              </p>
            ) : null}
          </div>
        </section>
      ) : null}
    </div>
  );
}

function BantKachelView({ kachel }: { kachel: BantKachel }) {
  const geklaert = kachel.status === "geklaert";
  return (
    <article
      data-bant={kachel.key}
      data-status={kachel.status}
      className="rounded-md border border-line bg-surface p-4"
    >
      <p className="text-caption font-medium text-ink-muted">{kachel.kuerzel}</p>
      <h3 className="mt-1 text-h2 text-ink">{kachel.label}</h3>
      <p className={`mt-2 text-body font-medium ${geklaert ? "text-status-ok" : "text-ink-muted"}`}>
        {geklaert ? "Geklärt" : "Offen"}
      </p>
      {kachel.wert ? <p className="mt-1 text-body-sm text-ink">{kachel.wert}</p> : null}
    </article>
  );
}
