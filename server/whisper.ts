import type { IncomingMessage, ServerResponse } from "node:http";
import {
  normalizeAzureEndpoint,
  whisperDeploymentName,
} from "../lib/agent/endpoint";
import { redactSecrets } from "../lib/live/redact";

const MAX_AUDIO = 8 * 1024 * 1024;

type FetchImpl = typeof fetch;

export type TranscribeDeps = {
  body: Buffer;
  contentType: string;
  env?: Record<string, string | undefined>;
  fetchImpl?: FetchImpl;
  log?: (message: string) => void;
};

export type TranscribeResult = {
  status: number;
  body: { text?: string; message?: string };
  retryAfter?: string | null;
};

function secretsOf(env: Record<string, string | undefined>): string[] {
  const key = env.AZURE_OPENAI_API_KEY?.trim() ?? "";
  return key ? [key] : [];
}

export function whisperTranscriptionUrl(
  endpoint: string,
  deployment: string,
  apiVersion: string,
): string {
  const base = normalizeAzureEndpoint(endpoint);
  const params = new URLSearchParams({ "api-version": apiVersion });
  return `${base}/openai/deployments/${encodeURIComponent(deployment)}/audio/transcriptions?${params}`;
}

function readRaw(req: IncomingMessage, limit: number): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    const chunks: Buffer[] = [];
    let size = 0;
    req.on("data", (chunk: Buffer) => {
      size += chunk.length;
      if (size > limit) {
        reject(new Error("too_large"));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on("end", () => resolve(Buffer.concat(chunks)));
    req.on("error", reject);
  });
}

function send(
  res: ServerResponse,
  status: number,
  body: unknown,
  retryAfter?: string | null,
) {
  if (res.writableEnded) return;
  res.statusCode = status;
  res.setHeader("content-type", "application/json; charset=utf-8");
  if (retryAfter) res.setHeader("retry-after", retryAfter);
  res.end(JSON.stringify(body));
}

/** Whisper audio/transcriptions. Der Schlüssel bleibt in diesem Prozess. */
export async function transcribeAudio(input: TranscribeDeps): Promise<TranscribeResult> {
  const env = input.env ?? process.env;
  const log = input.log ?? (() => undefined);
  const hidden = secretsOf(env);
  const endpoint = env.AZURE_OPENAI_ENDPOINT?.trim() ?? "";
  const apiKey = env.AZURE_OPENAI_API_KEY?.trim() ?? "";
  const apiVersion = env.AZURE_OPENAI_API_VERSION?.trim() || "2025-04-01-preview";
  let deployment: string;
  try {
    deployment = whisperDeploymentName(env);
  } catch {
    deployment = "";
  }
  if (!endpoint || !apiKey || !deployment) {
    log("whisper_missing_env");
    return { status: 403, body: { message: "Zugang zu Azure OpenAI fehlt." } };
  }
  if (input.body.length === 0) {
    return { status: 400, body: { message: "Tonstück ist leer." } };
  }

  const type = input.contentType.split(";")[0] || "audio/webm";
  const form = new FormData();
  form.append("file", new Blob([new Uint8Array(input.body)], { type }), "chunk.webm");
  form.append("language", "de");
  form.append("response_format", "text");
  form.append("model", deployment);

  const fetchImpl = input.fetchImpl ?? fetch;
  try {
    const response = await fetchImpl(whisperTranscriptionUrl(endpoint, deployment, apiVersion), {
      method: "POST",
      headers: { "api-key": apiKey },
      body: form,
    });
    const raw = await response.text();
    const safe = redactSecrets(raw, hidden);
    if (response.status === 429) {
      log(`whisper_429 ${safe.slice(0, 180)}`);
      return {
        status: 429,
        retryAfter: response.headers.get("retry-after"),
        body: { message: "Transkription ausgelastet." },
      };
    }
    if (!response.ok) {
      log(`whisper_failed ${response.status} ${safe.slice(0, 180)}`);
      return { status: response.status === 401 || response.status === 403 ? 403 : 502, body: { message: "Transkription fehlgeschlagen." } };
    }
    let text = safe.trim();
    if (text.startsWith("{")) {
      try {
        const parsed = JSON.parse(text) as { text?: unknown };
        if (typeof parsed.text === "string") text = parsed.text;
      } catch {
        text = safe.trim();
      }
    }
    return { status: 200, body: { text } };
  } catch (err) {
    const message = err instanceof Error ? err.message : "whisper_failed";
    log(redactSecrets(message, hidden).slice(0, 180));
    return { status: 502, body: { message: "Transkription fehlgeschlagen." } };
  }
}

export async function handleTranscribeRequest(
  req: IncomingMessage,
  res: ServerResponse,
) {
  try {
    const body = await readRaw(req, MAX_AUDIO);
    const contentType =
      typeof req.headers["content-type"] === "string"
        ? req.headers["content-type"]
        : "audio/webm";
    const result = await transcribeAudio({
      body,
      contentType,
      log: (message) => {
        console.error(message);
      },
    });
    send(res, result.status, result.body, result.retryAfter);
  } catch (err) {
    const tooLarge = err instanceof Error && err.message === "too_large";
    send(res, tooLarge ? 413 : 400, {
      message: tooLarge ? "Tonstück ist zu gross." : "Tonstück ist unlesbar.",
    });
  }
}
