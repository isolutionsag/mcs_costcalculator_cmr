import type { OpportunitiesBase } from "../../generated/models/OpportunitiesModel";
import { LOKALE_TEST_OPPORTUNITY } from "@/lib/data/crm";
import { readsCrm } from "@/lib/data/repository";
import type { FrageAntwort } from "./beleg";
import { frageById } from "./fragen";

const PROBE_ID = "00000000-0000-0000-0000-000000000000";
const FELD_LAENGE = 100;

export interface CrmSchreibErgebnis {
  ok: boolean;
  /** true, wenn der Connector den Aufruf annimmt. Ein fehlender Datensatz zählt nicht als Verbot. */
  schreibenErreichbar: boolean;
  message: string;
}

function failureText(error: unknown): string {
  if (error instanceof Error && error.message === "timeout") {
    return "Der CRM-Connector hat nicht geantwortet.";
  }
  if (error instanceof Error && error.message) return error.message;
  if (typeof error === "string" && error) return error;
  if (error && typeof error === "object" && "message" in error) {
    const message = (error as { message?: unknown }).message;
    if (typeof message === "string" && message) return message;
  }
  try {
    return JSON.stringify(error);
  } catch {
    return "CRM-Aufruf fehlgeschlagen.";
  }
}

function nichtGefunden(text: string): boolean {
  return /not found|nicht gefunden|404|resource not found|does not exist/i.test(text);
}

function verboten(text: string): boolean {
  return /403|401|forbidden|unauthorized|privilege|access denied|secured field/i.test(text);
}

function mitFrist<T>(promise: Promise<T>, ms = 12_000): Promise<T> {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error("timeout")), ms);
    promise.then(
      (value) => {
        clearTimeout(timer);
        resolve(value);
      },
      (error: unknown) => {
        clearTimeout(timer);
        reject(error);
      },
    );
  });
}

const OHNE_VERBINDUNG: CrmSchreibErgebnis = {
  ok: false,
  schreibenErreichbar: false,
  message:
    "Auf dieser Seite ist der CRM-Connector nicht verbunden. Schreiben lässt sich im Play-Host prüfen. Es wurde keine Opportunity angelegt und nichts an einem Kunden geändert.",
};

/**
 * Prüft Schreiben, ohne eine echte Opportunity zu ändern.
 * Ein PATCH auf eine nicht vorhandene Id legt keinen Datensatz an.
 */
export async function pruefeCrmSchreiben(): Promise<CrmSchreibErgebnis> {
  if (!readsCrm()) return OHNE_VERBINDUNG;
  try {
    const { default: OpportunitiesService } = await import(
      "../../generated/services/OpportunitiesService"
    );
    const result = await mitFrist(
      OpportunitiesService.UpdateRecord(PROBE_ID, {
        description: "Presales-Probe, dieser Datensatz existiert nicht.",
      }),
    );
    if (result.success) {
      return {
        ok: false,
        schreibenErreichbar: true,
        message:
          "Der Probe-Aufruf hat einen Datensatz getroffen. Es wurde nichts weitergeschrieben. Bitte prüfe die Opportunity mit der Id 00000000-0000-0000-0000-000000000000.",
      };
    }
    const text = failureText(result.error);
    if (nichtGefunden(text)) {
      return {
        ok: true,
        schreibenErreichbar: true,
        message:
          "Schreiben ist erreichbar. Die Probe-Opportunity gibt es nicht, deshalb wurde nichts gespeichert.",
      };
    }
    if (verboten(text)) {
      return {
        ok: false,
        schreibenErreichbar: false,
        message: "Schreiben ins CRM ist mit dieser Verbindung nicht erlaubt.",
      };
    }
    return {
      ok: false,
      schreibenErreichbar: false,
      message: text,
    };
  } catch (error) {
    return {
      ok: false,
      schreibenErreichbar: false,
      message: failureText(error),
    };
  }
}

function kuerzen(value: string): string {
  const text = value.trim();
  if (text.length <= FELD_LAENGE) return text;
  return `${text.slice(0, FELD_LAENGE - 1)}…`;
}

/**
 * Schreibt Zusammenfassung und belegte S-Felder.
 * Eine bestehende Beschreibung wird nicht ersetzt.
 */
export async function schreibeFallInsCrm(input: {
  opportunityId: string;
  zusammenfassung: string | null;
  antworten: FrageAntwort[];
}): Promise<CrmSchreibErgebnis> {
  if (!readsCrm()) return OHNE_VERBINDUNG;
  if (input.opportunityId === LOKALE_TEST_OPPORTUNITY.id) {
    return {
      ok: false,
      schreibenErreichbar: false,
      message:
        "Der Testfall liegt nur lokal. Fürs CRM eine Opportunity aus der Liste wählen.",
    };
  }
  try {
    const { default: OpportunitiesService } = await import(
      "../../generated/services/OpportunitiesService"
    );
    const current = await mitFrist(
      OpportunitiesService.GetItem(input.opportunityId, "opportunityid,description"),
    );
    if (!current.success || !current.data) {
      return {
        ok: false,
        schreibenErreichbar: !verboten(failureText(current.error)),
        message: failureText(current.error),
      };
    }
    const felder: Partial<OpportunitiesBase> = {};
    const alsText = felder as Record<string, string>;
    for (const antwort of input.antworten) {
      if (antwort.status !== "beantwortet" || !antwort.text || !antwort.beleg) continue;
      const frage = frageById(antwort.id);
      if (!frage?.crmFeld) continue;
      alsText[frage.crmFeld] = kuerzen(antwort.text);
    }
    const bestehendeBeschreibung = current.data.description?.trim() ?? "";
    if (input.zusammenfassung?.trim() && !bestehendeBeschreibung) {
      felder.description = input.zusammenfassung.trim();
    }
    if (Object.keys(felder).length === 0) {
      return {
        ok: false,
        schreibenErreichbar: true,
        message: bestehendeBeschreibung
          ? "Die Opportunity hat schon eine Beschreibung. Es gibt keine belegte S-Antwort zum Schreiben."
          : "Keine belegte Antwort zum Schreiben.",
      };
    }
    const written = await mitFrist(
      OpportunitiesService.UpdateRecord(input.opportunityId, felder),
    );
    if (!written.success) {
      const text = failureText(written.error);
      return {
        ok: false,
        schreibenErreichbar: !verboten(text),
        message: text,
      };
    }
    return {
      ok: true,
      schreibenErreichbar: true,
      message: bestehendeBeschreibung
        ? "S-Felder geschrieben. Die bestehende Beschreibung blieb."
        : "Zusammenfassung und S-Felder geschrieben.",
    };
  } catch (error) {
    return {
      ok: false,
      schreibenErreichbar: false,
      message: failureText(error),
    };
  }
}
