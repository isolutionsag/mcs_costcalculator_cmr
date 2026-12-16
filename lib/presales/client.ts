import { completeWithFoundry } from "@/lib/agent/foundry";
import { mapAgentError } from "@/lib/agent/proposal";
import {
  callModellSchema,
  callNutzertext,
  callSystemPrompt,
  type CallModell,
} from "./call-auswertung";
import { PREISBASIS } from "./preisbasis";
import { QUESTIONNAIRE_FRAGEN } from "./questionnaire-fragen";
import {
  questionnaireModellSchema,
  questionnaireNutzertext,
  questionnaireSystemPrompt,
  type QuestionnaireModell,
} from "./questionnaire-vorbereitung";
import {
  richtpreisModellSchema,
  richtpreisNutzertext,
  richtpreisSystemPrompt,
  type RichtpreisModell,
} from "./richtpreis-entwurf";
import { discoverySystemPrompt, discoveryVorschlagSchema, type DiscoveryVorschlag } from "./schema";
import {
  workshopModellSchema,
  workshopNutzertext,
  workshopSystemPrompt,
  type WorkshopModell,
} from "./workshop-entwurf";
import {
  zusammenfassungModellSchema,
  zusammenfassungNutzertext,
  zusammenfassungSystemPrompt,
  type ZusammenfassungModell,
} from "./zusammenfassung-vorschlag";

function ueberVerbindung(): boolean {
  return (
    typeof window !== "undefined" &&
    (window.parent !== window || window.location.hostname !== "localhost")
  );
}

export async function vorschlagAusTranskript(input: {
  transcript: string;
  abschluss: boolean;
}): Promise<DiscoveryVorschlag> {
  const transcript = input.transcript.trim();
  if (!transcript) throw new Error("empty_request");
  if (ueberVerbindung()) {
    return completeWithFoundry(
      discoveryVorschlagSchema,
      "discovery_vorschlag",
      discoverySystemPrompt(input.abschluss),
      `Transkript:\n${transcript}`,
    );
  }
  const response = await fetch("/api/presales/discovery", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ transcript, abschluss: input.abschluss }),
  });
  let payload: unknown;
  try {
    payload = await response.json();
  } catch {
    throw new Error("Agent-Aufruf fehlgeschlagen.");
  }
  if (!response.ok) {
    const message =
      payload &&
      typeof payload === "object" &&
      "message" in payload &&
      typeof payload.message === "string"
        ? payload.message
        : mapAgentError(new Error("agent_failed")).message;
    throw new Error(message);
  }
  return discoveryVorschlagSchema.parse(
    payload && typeof payload === "object" && "vorschlag" in payload
      ? payload.vorschlag
      : null,
  );
}

/**
 * Einziger Aufruf für den Discovery-Call.
 * Im Play-Host die Foundry-Verbindung, lokal der Dev-Server. Der Schlüssel bleibt dort.
 */
export async function werteDiscoveryCall(input: {
  transcript: string;
  bekannt: string;
  abschluss: boolean;
}): Promise<CallModell> {
  const transcript = input.transcript.trim();
  if (!transcript) throw new Error("empty_request");
  const system = callSystemPrompt(input.abschluss);
  const user = callNutzertext(transcript, input.bekannt);
  if (ueberVerbindung()) {
    return completeWithFoundry(callModellSchema, "call_auswertung", system, user);
  }
  const response = await fetch("/api/presales/discovery", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({
      modus: "call",
      transcript,
      bekannt: input.bekannt,
      abschluss: input.abschluss,
    }),
  });
  let payload: unknown;
  try {
    payload = await response.json();
  } catch {
    throw new Error("Agent-Aufruf fehlgeschlagen.");
  }
  if (!response.ok) {
    const message =
      payload &&
      typeof payload === "object" &&
      "message" in payload &&
      typeof payload.message === "string"
        ? payload.message
        : mapAgentError(new Error("agent_failed")).message;
    throw new Error(message);
  }
  return callModellSchema.parse(
    payload && typeof payload === "object" && "auswertung" in payload
      ? payload.auswertung
      : null,
  );
}

async function modellVomServer<T>(
  body: Record<string, unknown>,
  schema: { parse: (value: unknown) => T },
  feld: string,
): Promise<T> {
  const response = await fetch("/api/presales/discovery", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
  });
  let payload: unknown;
  try {
    payload = await response.json();
  } catch {
    throw new Error("Agent-Aufruf fehlgeschlagen.");
  }
  if (!response.ok) {
    const message =
      payload &&
      typeof payload === "object" &&
      "message" in payload &&
      typeof payload.message === "string"
        ? payload.message
        : mapAgentError(new Error("agent_failed")).message;
    throw new Error(message);
  }
  const roh =
    payload && typeof payload === "object" && feld in payload
      ? (payload as Record<string, unknown>)[feld]
      : null;
  return schema.parse(roh);
}

/** Dieselbe Verbindung wie der Discovery-Call. Der Schlüssel bleibt ausserhalb des Codes. */
export async function entwurfVomAgent(kontext: string): Promise<RichtpreisModell> {
  const text = kontext.trim();
  if (!text) throw new Error("empty_request");
  const system = richtpreisSystemPrompt(PREISBASIS);
  const user = richtpreisNutzertext(text);
  if (ueberVerbindung()) {
    return completeWithFoundry(richtpreisModellSchema, "richtpreis_entwurf", system, user);
  }
  return modellVomServer(
    { modus: "richtpreis", bekannt: text },
    richtpreisModellSchema,
    "entwurf",
  );
}

/** Dieselbe Verbindung wie der Discovery-Call. */
export async function zusammenfassungVomAgent(input: {
  kontext: string;
  bestehend: string;
  zusatz: string;
  quelle: string;
}): Promise<ZusammenfassungModell> {
  const system = zusammenfassungSystemPrompt();
  const user = zusammenfassungNutzertext(input);
  if (!user.trim()) throw new Error("empty_request");
  if (ueberVerbindung()) {
    return completeWithFoundry(
      zusammenfassungModellSchema,
      "zusammenfassung_vorschlag",
      system,
      user,
    );
  }
  return modellVomServer(
    {
      modus: "zusammenfassung",
      bekannt: input.kontext,
      zusatz: input.zusatz,
      bestehend: input.bestehend,
      quelle: input.quelle,
    },
    zusammenfassungModellSchema,
    "vorschlag",
  );
}

/** Dieselbe Verbindung wie der Discovery-Call. */
export async function questionnaireVomAgent(kontext: string): Promise<QuestionnaireModell> {
  const text = kontext.trim();
  if (!text) throw new Error("empty_request");
  const system = questionnaireSystemPrompt(QUESTIONNAIRE_FRAGEN);
  const user = questionnaireNutzertext(text);
  if (ueberVerbindung()) {
    return completeWithFoundry(
      questionnaireModellSchema,
      "questionnaire_vorbereitung",
      system,
      user,
    );
  }
  return modellVomServer(
    { modus: "questionnaire", bekannt: text },
    questionnaireModellSchema,
    "vorbereitung",
  );
}

/** Dieselbe Verbindung wie der Discovery-Call. */
export async function workshopVomAgent(kontext: string): Promise<WorkshopModell> {
  const text = kontext.trim();
  if (!text) throw new Error("empty_request");
  const system = workshopSystemPrompt();
  const user = workshopNutzertext(text);
  if (ueberVerbindung()) {
    return completeWithFoundry(workshopModellSchema, "workshop_entwurf", system, user);
  }
  return modellVomServer({ modus: "workshop", bekannt: text }, workshopModellSchema, "entwurf");
}
