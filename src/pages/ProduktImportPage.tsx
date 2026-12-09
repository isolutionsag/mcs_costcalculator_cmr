import { useState } from "react";
import { Link } from "react-router-dom";
import {
  importProduktKatalog,
  type ProduktImportProgress,
  type ProduktImportResult,
} from "@/lib/data/import-produkte";

export function ProduktImportPage() {
  const [progress, setProgress] = useState<ProduktImportProgress | null>(null);
  const [result, setResult] = useState<ProduktImportResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [running, setRunning] = useState(false);

  function start() {
    if (running) return;
    setRunning(true);
    setResult(null);
    setError(null);
    const report = (next: ProduktImportProgress) => {
      setProgress(next);
      void fetch("/api/dev/produkt-import", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(next),
      });
    };
    void importProduktKatalog(report)
      .then((done) => {
        setResult(done);
      })
      .catch((cause: unknown) => {
        const message = cause instanceof Error ? cause.message : String(cause);
        setError(message);
        void fetch("/api/dev/produkt-import", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ phase: "fehler", message }),
        });
      })
      .finally(() => setRunning(false));
  }

  return (
    <main style={{ fontFamily: "Figtree, sans-serif", padding: 32, maxWidth: 720 }}>
      <h1>Produktimport</h1>
      <p>
        Schreibt den Katalog nach mcs_produkt. Eine vorhandene Kombination aus Name, Kundentyp und
        Zahlungsmodell wird aktualisiert. Die alten Einzelzeilen für Intune und Endpoint werden
        stillgelegt.
      </p>
      <p>
        <button type="button" onClick={start} disabled={running} data-import-start="">
          {running ? "Import läuft" : "Katalog importieren"}
        </button>
      </p>
      <p>
        <Link to="/einstellungen">Zurück zu den Einstellungen</Link>
      </p>
      {running && progress ? <p data-import-status={progress.phase}>{progress.message}</p> : null}
      {error ? <p data-import-error="">{error}</p> : null}
      {result ? (
        <p data-import-result="">
          {result.written} neu, {result.updated} aktualisiert, {result.deactivated} stillgelegt,{" "}
          {result.failed} Fehler, {result.total} im Katalog.
        </p>
      ) : null}
      {result?.failures.length ? (
        <ul>
          {result.failures.map((line) => (
            <li key={line}>{line}</li>
          ))}
        </ul>
      ) : null}
    </main>
  );
}
