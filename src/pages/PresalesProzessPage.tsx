import { PROZESS_SCHRITTE } from "@/lib/presales/prozess-schritte";

const SCHRITTE = PROZESS_SCHRITTE.map((schritt) => schritt.name);

export function PresalesProzessPage() {
  return (
    <div className="mx-auto flex w-full max-w-5xl flex-col gap-6 px-8 py-8">
      <div>
        <h1 className="text-title text-ink">Prozess</h1>
        <p className="mt-1 max-w-2xl text-body text-ink-muted">
          Von der Opportunity bis zum Angebot. Discovery Call, Richtpreis und
          Questionnaire laufen in der Opportunity.
        </p>
      </div>
      <ol className="border-y border-line">
        {SCHRITTE.map((schritt, index) => (
          <li
            key={schritt}
            className="flex items-baseline gap-4 border-b border-line py-4 last:border-b-0"
          >
            <span className="w-6 text-caption text-ink-muted tabular-nums">
              {index + 1}
            </span>
            <span className="text-body text-ink">{schritt}</span>
          </li>
        ))}
      </ol>
    </div>
  );
}
