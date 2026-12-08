import type { IncomingMessage, ServerResponse } from "node:http";
import { agentRequestSchema } from "../lib/agent/proposal";
import {
  beginLogin,
  finishLogin,
  liveConfig,
  sellerFromRequest,
  sendJson,
} from "./live/auth";
import { liveCallFor, type LiveSnapshot } from "./live/session";

const BODY_LIMIT = 1_500_000;

export async function handleLiveRequest(req: IncomingMessage, res: ServerResponse) {
  const requestUrl = new URL(req.url ?? "/", "http://localhost");
  const path = requestUrl.pathname;

  if (path === "/api/live/login" && req.method === "GET") {
    beginLogin(res);
    return;
  }
  if (path === "/api/live/callback" && req.method === "GET") {
    await finishLogin(res, requestUrl);
    return;
  }

  const seller = sellerFromRequest(req);
  if (path === "/api/live/session" && req.method === "GET") {
    sendJson(res, 200, publicStatus(seller ? liveCallFor(seller).snapshot() : null, seller));
    return;
  }
  if (!seller) {
    sendJson(res, 401, { message: "Zuerst mit Teams anmelden." });
    return;
  }
  const call = liveCallFor(seller);

  if (path === "/api/live/events" && req.method === "GET") {
    streamEvents(req, res, call, seller.name);
    return;
  }
  if (path === "/api/live/start" && req.method === "POST") {
    const current = await readCurrent(req);
    await call.start(current);
    sendJson(res, 200, publicStatus(call.snapshot(), seller));
    return;
  }
  if (path === "/api/live/stop" && req.method === "POST") {
    await call.stop();
    sendJson(res, 200, publicStatus(call.snapshot(), seller));
    return;
  }
  if (path === "/api/live/state" && req.method === "POST") {
    const current = await readCurrent(req);
    if (current) call.setCurrent(current);
    sendJson(res, 200, { ok: true });
    return;
  }
  sendJson(res, 404, { message: "Unbekannt." });
}

function publicStatus(
  snapshot: LiveSnapshot | null,
  seller: { name: string } | null,
) {
  return {
    configured: liveConfig().configured,
    signedIn: Boolean(seller),
    name: seller?.name ?? null,
    status: snapshot?.status ?? "idle",
    meeting: snapshot?.meeting ?? null,
    error: snapshot?.error ?? null,
    segments: snapshot?.segments ?? 0,
    latest: snapshot?.latest ?? null,
    busy: snapshot?.busy ?? false,
  };
}

function streamEvents(
  req: IncomingMessage,
  res: ServerResponse,
  call: ReturnType<typeof liveCallFor>,
  name: string,
) {
  res.statusCode = 200;
  res.setHeader("content-type", "text/event-stream; charset=utf-8");
  res.setHeader("cache-control", "no-cache, no-transform");
  res.setHeader("connection", "keep-alive");
  res.flushHeaders?.();
  const write = (event: string, data: unknown) => {
    if (res.writableEnded) return;
    res.write(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`);
  };
  const unsubscribe = call.subscribe((event) => {
    if (event.type === "status") {
      write("status", publicStatus(event.snapshot, { name }));
      return;
    }
    write("proposal", { proposal: event.proposal });
  });
  const heartbeat = setInterval(() => {
    if (!res.writableEnded) res.write(": ping\n\n");
  }, 20_000);
  req.on("close", () => {
    clearInterval(heartbeat);
    unsubscribe();
  });
}

async function readCurrent(req: IncomingMessage) {
  const body = await readBody(req);
  const parsed = agentRequestSchema.pick({ current: true }).partial().safeParse(body);
  if (!parsed.success) return undefined;
  return parsed.data.current;
}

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
