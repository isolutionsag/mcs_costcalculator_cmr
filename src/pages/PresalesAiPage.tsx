import { useEffect, useState } from "react";
import { DiscoveryCall } from "@/components/presales/discovery-call";
import { SegmentedControl, SelectField } from "@/components/ui";
import {
  LOKALE_TEST_OPPORTUNITY,
  listOpportunities,
  type CrmOpportunity,
} from "@/lib/data/crm";
import { getFall } from "@/lib/presales/fall";
import { kontextFuerAgent } from "@/lib/presales/schritt-stand";
import { AiPage } from "@/src/pages/AiPage";

const STORAGE_KEY = "mcs-presales-ai-opportunity";

type Ansicht = "chat" | "call";

export function PresalesAiPage() {
  const [opportunities, setOpportunities] = useState<CrmOpportunity[]>([
    LOKALE_TEST_OPPORTUNITY,
  ]);
  const [ansicht, setAnsicht] = useState<Ansicht>("chat");
  const [opportunityId, setOpportunityId] = useState(() => {
    try {
      return sessionStorage.getItem(STORAGE_KEY) ?? "";
    } catch {
      return "";
    }
  });

  useEffect(() => {
    let cancelled = false;
    void listOpportunities()
      .then((rows) => {
        if (cancelled) return;
        const mitTest = rows.some((item) => item.id === LOKALE_TEST_OPPORTUNITY.id)
          ? rows
          : [LOKALE_TEST_OPPORTUNITY, ...rows];
        setOpportunities(mitTest);
      })
      .catch(() => {
        if (!cancelled) setOpportunities([LOKALE_TEST_OPPORTUNITY]);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  function waehle(id: string) {
    setOpportunityId(id);
    try {
      if (id) sessionStorage.setItem(STORAGE_KEY, id);
      else sessionStorage.removeItem(STORAGE_KEY);
    } catch {
      // Ohne Storage bleibt die Auswahl nur für diesen Aufruf.
    }
  }

  const fall = opportunityId ? getFall(opportunityId) : null;
  const kontext = fall ? kontextFuerAgent(fall) : "";
  const gewaehlt = opportunities.find((item) => item.id === opportunityId);

  return (
    <div className="flex min-h-screen flex-col">
      <div className="border-b border-line px-8 py-4">
        <div className="max-w-md">
          <SelectField
            id="presales-ai-opportunity"
            label="Opportunity"
            placeholder="Opportunity verbinden"
            value={opportunityId || undefined}
            onValueChange={waehle}
            options={opportunities.map((item) => ({
              value: item.id,
              label: item.customer ? `${item.name} · ${item.customer}` : item.name,
            }))}
          />
        </div>
        {gewaehlt ? (
          <p className="mt-3 max-w-3xl text-body-sm text-ink-muted">
            {fall
              ? "Der Chat liest die erfassten Schritte und Felder dieser Opportunity und fragt nichts davon erneut."
              : "Diese Opportunity hat noch keine erfassten Angaben."}
          </p>
        ) : null}
        {kontext ? (
          <pre className="sr-only" data-kontext="opportunity">
            {kontext}
          </pre>
        ) : null}
        <div className="mt-4">
          <SegmentedControl
            ariaLabel="Ansicht"
            size="sm"
            value={ansicht}
            onChange={setAnsicht}
            options={[
              { value: "chat", label: "Chat" },
              { value: "call", label: "Call" },
            ]}
          />
        </div>
      </div>
      {ansicht === "call" ? (
        gewaehlt ? (
          <DiscoveryCall key={gewaehlt.id} opportunity={gewaehlt} fall={fall} />
        ) : (
          <p className="px-8 py-6 text-body text-ink">Verbinde zuerst eine Opportunity.</p>
        )
      ) : (
        <AiPage kontext={kontext} />
      )}
    </div>
  );
}
