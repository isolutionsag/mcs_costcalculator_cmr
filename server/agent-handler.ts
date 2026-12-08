import type { IncomingMessage, ServerResponse } from "node:http";
import { proposeWithAzure } from "../lib/agent/azure";
import { agentRequestSchema, mapAgentError } from "../lib/agent/proposal";

const BODY_LIMIT = 1_500_000;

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

export async function handleAgentRequest(
  req: IncomingMessage,
  res: ServerResponse,
) {
  try {
    const body = await readBody(req);
    const parsed = agentRequestSchema.safeParse(body);
    if (!parsed.success) {
      const tooLong = parsed.error.issues.some((issue) => issue.code === "too_big");
      sendJson(res, 400, {
        message: tooLong
          ? "Der Text ist zu lang."
          : "Anfrage ist unvollständig.",
      });
      return;
    }
    const proposal = await proposeWithAzure(parsed.data);
    sendJson(res, 200, { proposal });
  } catch (err) {
    const mapped = mapAgentError(err);
    sendJson(res, mapped.status, { message: mapped.message });
  }
}
