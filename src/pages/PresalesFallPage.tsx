import { useCallback, useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import { SchrittBereich } from "@/components/presales/schritt-bereich";
import { SegmentedControl } from "@/components/ui";
import {
  LOKALE_TEST_OPPORTUNITY,
  listOpportunities,
  type CrmOpportunity,
} from "@/lib/data/crm";
import type { FrageAntwort } from "@/lib/presales/beleg";
import { getFall, neuerFall, saveFall, type PresalesFall } from "@/lib/presales/fall";
import { PROZESS_SCHRITTE, schrittById, type ProzessSchritt } from "@/lib/presales/prozess-schritte";
import {
  oeffneWieder,
  setzeEntscheidung,
  speichereFelder,
  ueberspringeOptional,
} from "@/lib/presales/schritt-stand";
import { uebernehmeZusammenfassung } from "@/lib/presales/zusammenfassung-vorschlag";

export function PresalesFallPage() {
  const { id = "" } = useParams();
  const [opportunity, setOpportunity] = useState<CrmOpportunity | null>(null);
  const [fall, setFall] = useState<PresalesFall | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [ansicht, setAnsicht] = useState<"notizen" | "kunde" | "prozess">("notizen");

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      const known = getFall(id);
      try {
        const rows = await listOpportunities();
        const found =
          rows.find((item) => item.id === id) ??
          (id === LOKALE_TEST_OPPORTUNITY.id ? LOKALE_TEST_OPPORTUNITY : null);
        if (cancelled) return;
        if (!found && !known) {
          setError("Opportunity nicht gefunden.");
          return;
        }
        const basis = found ?? {
          id,
          name: known?.opportunityName ?? "Opportunity",
          customer: known?.customer ?? "",
          accountId: known?.accountId ?? null,
        };
        setOpportunity(basis);
        setFall(
          known ??
            neuerFall({
              id: basis.id,
              opportunityName: basis.name,
              customer: basis.customer,
              accountId: basis.accountId,
            }),
        );
      } catch {
        if (cancelled) return;
        const basis =
          id === LOKALE_TEST_OPPORTUNITY.id
            ? LOKALE_TEST_OPPORTUNITY
            : {
                id,
                name: known?.opportunityName ?? "Opportunity",
                customer: known?.customer ?? "",
                accountId: known?.accountId ?? null,
              };
        setOpportunity(basis);
        setFall(
          known ??
            neuerFall({
              id: basis.id,
              opportunityName: basis.name,
              customer: basis.customer,
              accountId: basis.accountId,
            }),
        );
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [id]);

  const commit = useCallback((next: PresalesFall) => {
    setFall(next);
    saveFall(next);
  }, []);

  if (error) {
    return (
      <div className="px-8 py-8">
        <p className="text-body text-ink">{error}</p>
      </div>
    );
  }
  if (!fall || !opportunity) {
    return (
      <div className="px-8 py-8">
        <p className="text-body text-ink-muted">Laden…</p>
      </div>
    );
  }

  const aktuellerFall = fall;

  function ausAktuellem(recipe: (current: PresalesFall) => PresalesFall) {
    commit(recipe(getFall(aktuellerFall.id) ?? aktuellerFall));
  }

  function speichereSchritt(
    current: PresalesFall,
    schritt: ProzessSchritt,
    felder: Record<string, string>,
    abschliessen: boolean,
  ) {
    const frageIds = new Set(
      schritt.felder
        .filter((feld) => feld.frageId && Object.prototype.hasOwnProperty.call(felder, feld.id))
        .map((feld) => feld.id),
    );
    const felderOhneFragen = Object.fromEntries(
      Object.entries(felder).filter(([feldId]) => !frageIds.has(feldId)),
    );
    const next =
      frageIds.size === 0
        ? current
        : { ...current, antworten: antwortenAusFeldern(current.antworten, frageIds, felder) };
    return speichereFelder(next, schritt.id, felderOhneFragen, abschliessen);
  }

  return (
    <div className="flex min-h-screen flex-col">
      <div className="border-b border-line px-8 pt-8 pb-4">
        <h1 className="text-title text-ink">{opportunity.name}</h1>
        <p className="mt-1 text-body text-ink-muted">{opportunity.customer}</p>
        {fall.geschlossen ? (
          <p className="mt-3 text-body text-ink" role="status">
            Opportunity geschlossen.
          </p>
        ) : null}
        <div className="mt-6">
          <SegmentedControl
            ariaLabel="Ansicht"
            size="sm"
            value={ansicht}
            onChange={setAnsicht}
            options={[
              { value: "notizen", label: "Notizen Meeting" },
              { value: "kunde", label: "Information Kunde" },
              { value: "prozess", label: "Prozess" },
            ]}
          />
        </div>
      </div>
      <div
        className={
          ansicht === "notizen"
            ? "grid w-full grid-cols-1 items-start gap-6 px-8 py-8 lg:grid-cols-6"
            : "mx-auto flex w-full max-w-6xl flex-col px-8"
        }
      >
        {schritteDerAnsicht(ansicht).map((eintrag) => {
          const schritt = schrittById(eintrag.id);
          if (!schritt) return null;
          const meetingZelle = "lg:col-span-3";
          return (
            <section
              key={`${ansicht}-${schritt.id}`}
              className={
                ansicht === "notizen"
                  ? `rounded-md border border-line p-6 ${meetingZelle}`
                  : "border-t border-line py-8 first:border-t-0"
              }
            >
              <SchrittBereich
                fall={fall}
                schritt={schritt}
                titel={eintrag.titel}
                feldIds={eintrag.feldIds}
                spalten={ansicht === "kunde" && schritt.id === "discovery"}
                grosseFelder={ansicht === "notizen" && schritt.id === "discovery"}
                zeigeBereitsErfasst={false}
                onSave={(felder) =>
                  ausAktuellem((current) => speichereSchritt(current, schritt, felder, false))
                }
                onComplete={(felder) =>
                  ausAktuellem((current) => speichereSchritt(current, schritt, felder, true))
                }
                onDecision={(wert, felder) =>
                  ausAktuellem((current) => setzeEntscheidung(current, schritt.id, wert, felder))
                }
                onSkip={() => ausAktuellem((current) => ueberspringeOptional(current, schritt.id))}
                onReopen={() => ausAktuellem((current) => oeffneWieder(current, schritt.id))}
                onUpdateSummary={(vorschlag) =>
                  ausAktuellem((current) => uebernehmeZusammenfassung(current, vorschlag))
                }
              />
            </section>
          );
        })}
      </div>
    </div>
  );
}

function schritteDerAnsicht(ansicht: "notizen" | "kunde" | "prozess"): Array<{
  id: string;
  titel?: string;
  feldIds?: string[];
}> {
  if (ansicht === "notizen") {
    return [
      { id: "discovery", titel: "Notizen Meeting", feldIds: ["notizen"] },
      { id: "zusammenfassung" },
      { id: "follow-up" },
      { id: "envisioning" },
    ];
  }
  if (ansicht === "kunde") {
    const kunde = schrittById("discovery");
    return [
      {
        id: "discovery",
        titel: "Information Kunde",
        feldIds: kunde?.felder.filter((feld) => feld.frageId).map((feld) => feld.id),
      },
      { id: "questionnaire" },
    ];
  }
  const ausgenommen = new Set(["discovery", "zusammenfassung", "follow-up", "envisioning", "questionnaire"]);
  return PROZESS_SCHRITTE.filter((schritt) => !ausgenommen.has(schritt.id)).map((schritt) => ({
    id: schritt.id,
  }));
}

function antwortenAusFeldern(
  antworten: FrageAntwort[],
  frageIds: Set<string>,
  felder: Record<string, string>,
): FrageAntwort[] {
  return antworten.map((antwort) => {
    if (!frageIds.has(antwort.id)) return antwort;
    const text = (felder[antwort.id] ?? "").trim();
    if (!text) {
      if (antwort.status === "uebersprungen") return antwort;
      return { ...antwort, status: "offen", text: null, beleg: null };
    }
    if (antwort.text === text) return antwort;
    return { ...antwort, status: "beantwortet", text, beleg: null };
  });
}
