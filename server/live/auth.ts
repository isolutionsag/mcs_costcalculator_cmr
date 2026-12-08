import { randomBytes } from "node:crypto";
import type { IncomingMessage, ServerResponse } from "node:http";

const COOKIE = "mcs_live";
const SCOPE =
  "openid profile offline_access api://workiq.svc.cloud.microsoft/WorkIQAgent.Ask";
const EIGHT_HOURS = 8 * 60 * 60;

export type Seller = {
  id: string;
  accessToken: string;
  refreshToken: string | null;
  expiresAt: number;
  oid: string;
  name: string;
};

type PendingLogin = {
  expiresAt: number;
};

export type LiveConfig = {
  tenantId: string;
  clientId: string;
  clientSecret: string;
  redirectUri: string;
  configured: boolean;
};

export function liveConfig(): LiveConfig {
  const tenantId = process.env.ENTRA_TENANT_ID?.trim() ?? "";
  const clientId = process.env.ENTRA_CLIENT_ID?.trim() ?? "";
  const clientSecret = process.env.ENTRA_CLIENT_SECRET?.trim() ?? "";
  const redirectUri =
    process.env.ENTRA_REDIRECT_URI?.trim() ||
    "http://localhost:3000/api/live/callback";
  return {
    tenantId,
    clientId,
    clientSecret,
    redirectUri,
    configured: Boolean(tenantId && clientId && clientSecret),
  };
}

function bag(): {
  sellers: Map<string, Seller>;
  pending: Map<string, PendingLogin>;
} {
  const root = globalThis as typeof globalThis & {
    __mcsLiveAuth?: {
      sellers: Map<string, Seller>;
      pending: Map<string, PendingLogin>;
    };
  };
  root.__mcsLiveAuth ??= {
    sellers: new Map(),
    pending: new Map(),
  };
  return root.__mcsLiveAuth;
}

export function sellerFromRequest(req: IncomingMessage): Seller | null {
  const id = readCookie(req.headers.cookie, COOKIE);
  if (!id) return null;
  return bag().sellers.get(id) ?? null;
}

export async function sellerToken(seller: Seller): Promise<string> {
  if (seller.expiresAt > Date.now() + 60_000) return seller.accessToken;
  if (!seller.refreshToken) {
    throw new Error("Die Teams-Anmeldung ist abgelaufen.");
  }
  const next = await tokenRequest({
    grant_type: "refresh_token",
    refresh_token: seller.refreshToken,
  });
  seller.accessToken = next.accessToken;
  seller.refreshToken = next.refreshToken ?? seller.refreshToken;
  seller.expiresAt = next.expiresAt;
  if (next.oid) seller.oid = next.oid;
  if (next.name) seller.name = next.name;
  return seller.accessToken;
}

export function beginLogin(res: ServerResponse) {
  const config = liveConfig();
  if (!config.configured) {
    sendJson(res, 503, {
      message: "Die Teams-Anmeldung ist auf dem Server noch nicht eingerichtet.",
    });
    return;
  }
  const state = randomBytes(24).toString("hex");
  bag().pending.set(state, { expiresAt: Date.now() + 10 * 60_000 });
  const url = new URL(
    `https://login.microsoftonline.com/${config.tenantId}/oauth2/v2.0/authorize`,
  );
  url.searchParams.set("client_id", config.clientId);
  url.searchParams.set("response_type", "code");
  url.searchParams.set("redirect_uri", config.redirectUri);
  url.searchParams.set("response_mode", "query");
  url.searchParams.set("scope", SCOPE);
  url.searchParams.set("state", state);
  res.statusCode = 302;
  res.setHeader("location", url.toString());
  res.end();
}

export async function finishLogin(res: ServerResponse, requestUrl: URL) {
  const config = liveConfig();
  const state = requestUrl.searchParams.get("state") ?? "";
  const pending = bag().pending.get(state);
  bag().pending.delete(state);
  const code = requestUrl.searchParams.get("code");
  if (!config.configured || !pending || pending.expiresAt < Date.now() || !code) {
    redirect(res, "/ai?live=fehlgeschlagen");
    return;
  }
  try {
    const token = await tokenRequest({
      grant_type: "authorization_code",
      code,
      redirect_uri: config.redirectUri,
    });
    if (!token.oid) {
      redirect(res, "/ai?live=fehlgeschlagen");
      return;
    }
    const id = randomBytes(24).toString("hex");
    bag().sellers.set(id, {
      id,
      accessToken: token.accessToken,
      refreshToken: token.refreshToken,
      expiresAt: token.expiresAt,
      oid: token.oid,
      name: token.name || "Verkäufer",
    });
    res.setHeader(
      "set-cookie",
      `${COOKIE}=${id}; HttpOnly; SameSite=Lax; Path=/; Max-Age=${EIGHT_HOURS}`,
    );
    redirect(res, "/ai");
  } catch {
    redirect(res, "/ai?live=fehlgeschlagen");
  }
}

async function tokenRequest(
  fields: Record<string, string>,
): Promise<{
  accessToken: string;
  refreshToken: string | null;
  expiresAt: number;
  oid: string;
  name: string;
}> {
  const config = liveConfig();
  const body = new URLSearchParams({
    client_id: config.clientId,
    client_secret: config.clientSecret,
    scope: SCOPE,
    ...fields,
  });
  const response = await fetch(
    `https://login.microsoftonline.com/${config.tenantId}/oauth2/v2.0/token`,
    {
      method: "POST",
      headers: { "content-type": "application/x-www-form-urlencoded" },
      body,
    },
  );
  const payload = (await response.json()) as {
    access_token?: string;
    refresh_token?: string;
    expires_in?: number;
    id_token?: string;
    error?: string;
  };
  if (!response.ok || !payload.access_token) {
    throw new Error(payload.error || "token_failed");
  }
  const claims = {
    ...jwtPayload(payload.access_token),
    ...jwtPayload(payload.id_token ?? ""),
  };
  return {
    accessToken: payload.access_token,
    refreshToken: payload.refresh_token ?? null,
    expiresAt: Date.now() + (payload.expires_in ?? 3600) * 1000,
    oid: typeof claims.oid === "string" ? claims.oid : "",
    name:
      typeof claims.name === "string"
        ? claims.name
        : typeof claims.preferred_username === "string"
          ? claims.preferred_username
          : "",
  };
}

function jwtPayload(token: string): Record<string, unknown> {
  const part = token.split(".")[1];
  if (!part) return {};
  try {
    return JSON.parse(Buffer.from(part, "base64url").toString("utf8")) as Record<
      string,
      unknown
    >;
  } catch {
    return {};
  }
}

function readCookie(header: string | undefined, name: string): string | null {
  if (!header) return null;
  for (const piece of header.split(";")) {
    const [key, ...rest] = piece.trim().split("=");
    if (key === name) return rest.join("=");
  }
  return null;
}

function redirect(res: ServerResponse, location: string) {
  res.statusCode = 302;
  res.setHeader("location", location);
  res.end();
}

export function sendJson(res: ServerResponse, status: number, body: unknown) {
  if (res.writableEnded) return;
  res.statusCode = status;
  res.setHeader("content-type", "application/json; charset=utf-8");
  res.end(JSON.stringify(body));
}
