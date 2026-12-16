import type { IncomingMessage, ServerResponse } from "node:http";
import { z } from "zod";
import { completeWithAzure } from "../lib/agent/azure";
import { mapAgentError } from "../lib/agent/proposal";
import {
  callModellSchema,
  callNutzertext,
  callSystemPrompt,
} from "../lib/presales/call-auswertung";
import { PREISBASIS } from "../lib/presales/preisbasis";
import { QUESTIONNAIRE_FRAGEN } from "../lib/presales/questionnaire-fragen";
import {
  questionnaireModellSchema,
  questionnaireNutzertext,
  questionnaireSystemPrompt,
} from "../lib/presales/questionnaire-vorbereitung";
import {
  richtpreisModellSchema,
  richtpreisNutzertext,
  richtpreisSystemPrompt,
} from "../lib/presales/richtpreis-entwurf";
import { discoverySystemPrompt, discoveryVorschlagSchema } from "../lib/presales/schema";
import {
  workshopModellSchema,
  workshopNutzertext,
  workshopSystemPrompt,
} from "../lib/presales/workshop-entwurf";
import {
  zusammenfassungModellSchema,
  zusammenfassungNutzertext,
  zusammenfassungSystemPrompt,
} from "../lib/presales/zusammenfassung-vorschlag";

const BODY_LIMIT = 1_500_000;

const bodySchema = z.object({
  transcript: z.string().max(200_000).optional().default(""),
  abschluss: z.boolean().optional().default(false),
  modus: z
    .enum(["discovery", "call", "richtpreis", "zusammenfassung", "questionnaire", "workshop"])
    .optional()
    .default("discovery"),
  bekannt: z.string().max(200_000).optional().default(""),
  zusatz: z.string().max(200_000).optional().default(""),
  bestehend: z.string().max(200_000).optional().default(""),
  quelle: z.string().max(200).optional().default(""),
});

function readBody(req: IncomingMessage): Promise<unknown> {
  return new Promise((resolve, reject) => {
    const chunks: Buffer[] = [];
    let size = 0;
    req.on("data", (chunk: Buffer) => {
      size += chunk.length;
      if (size > BODY_LIMIT) {
        reject(new Error("too_large"));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on("end", () => {
      try {
        resolve(JSON.parse(Buffer.concat(chunks).toString("utf8") || "{}"));
      } catch {
        reject(new Error("invalid_json"));
      }
    });
    req.on("error", reject);
  });
}

function sendJson(res: ServerResponse, status: number, body: unknown) {
  if (res.writableEnded) return;
  res.statusCode = status;
  res.setHeader("content-type", "application/json; charset=utf-8");
  res.end(JSON.stringify(body));
}

export async function handlePresalesRequest(
  req: IncomingMessage,
  res: ServerResponse,
) {
  try {
    const body = await readBody(req);
    const parsed = bodySchema.safeParse(body);
    if (!parsed.success) {
      sendJson(res, 400, { message: "Anfrage ist unvollständig." });
      return;
    }
    if (
      (parsed.data.modus === "discovery" || parsed.data.modus === "call") &&
      !parsed.data.transcript.trim()
    ) {
      sendJson(res, 400, { message: "Anfrage ist unvollständig." });
      return;
    }
    if (parsed.data.modus === "richtpreis") {
      if (!parsed.data.bekannt.trim()) {
        sendJson(res, 400, { message: "Anfrage ist unvollständig." });
        return;
      }
      const entwurf = await completeWithAzure(
        richtpreisModellSchema,
        "richtpreis_entwurf",
        richtpreisSystemPrompt(PREISBASIS),
        richtpreisNutzertext(parsed.data.bekannt),
      );
      sendJson(res, 200, { entwurf });
      return;
    }
    if (parsed.data.modus === "questionnaire") {
      if (!parsed.data.bekannt.trim()) {
        sendJson(res, 400, { message: "Anfrage ist unvollständig." });
        return;
      }
      const vorbereitung = await completeWithAzure(
        questionnaireModellSchema,
        "questionnaire_vorbereitung",
        questionnaireSystemPrompt(QUESTIONNAIRE_FRAGEN),
        questionnaireNutzertext(parsed.data.bekannt),
      );
      sendJson(res, 200, { vorbereitung });
      return;
    }
    if (parsed.data.modus === "workshop") {
      if (!parsed.data.bekannt.trim()) {
        sendJson(res, 400, { message: "Anfrage ist unvollständig." });
        return;
      }
      const entwurf = await completeWithAzure(
        workshopModellSchema,
        "workshop_entwurf",
        workshopSystemPrompt(),
        workshopNutzertext(parsed.data.bekannt),
      );
      sendJson(res, 200, { entwurf });
      return;
    }
    if (parsed.data.modus === "zusammenfassung") {
      const vorschlag = await completeWithAzure(
        zusammenfassungModellSchema,
        "zusammenfassung_vorschlag",
        zusammenfassungSystemPrompt(),
        zusammenfassungNutzertext({
          kontext: parsed.data.bekannt,
          bestehend: parsed.data.bestehend,
          zusatz: parsed.data.zusatz,
          quelle: parsed.data.quelle || "Notizen",
        }),
      );
      sendJson(res, 200, { vorschlag });
      return;
    }
    if (parsed.data.modus === "call") {
      const auswertung = await completeWithAzure(
        callModellSchema,
        "call_auswertung",
        callSystemPrompt(parsed.data.abschluss),
        callNutzertext(parsed.data.transcript, parsed.data.bekannt),
      );
      sendJson(res, 200, { auswertung });
      return;
    }
    const vorschlag = await completeWithAzure(
      discoveryVorschlagSchema,
      "discovery_vorschlag",
      discoverySystemPrompt(parsed.data.abschluss),
      `Transkript:\n${parsed.data.transcript}`,
    );
    sendJson(res, 200, { vorschlag });
  } catch (err) {
    const mapped = mapAgentError(err);
    sendJson(res, mapped.status, { message: mapped.message });
  }
}
