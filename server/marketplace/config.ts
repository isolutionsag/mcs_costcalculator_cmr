import { readFileSync } from "node:fs";
import path from "node:path";

export type MarketplaceMode = "mock" | "live";

export type MarketplaceAuthMode = "begin" | "legacy";

export type MockAuthResult = "authenticated" | "mfa_required";

export interface MarketplaceConfig {
  mode: MarketplaceMode;
  /** begin = IAuthorizationService/Authenticate, legacy = GetSessionToken. */
  authMode: MarketplaceAuthMode;
  baseUrl: string;
  username: string;
  password: string;
  marketplaceId: string;
  /** Nur für das Explore-Skript. Sync verwendet sie nicht. */
  mfaToken: string;
  mfaMethodId: string;
  /** Mock: authenticated oder mfa_required. */
  mockAuth: MockAuthResult;
  /** Nach dieser Zeit prüft der Client die Session mit PingPong. */
  tokenTtlMs: number;
}

const FILE_NAMES = [".env", ".env.local"] as const;

/**
 * Liest .env und danach .env.local. Werte, die der Prozess schon hat, bleiben.
 * Dateiinhalte werden nicht geloggt.
 */
export function loadEnvFiles(root = process.cwd()): void {
  const fromFiles: Record<string, string> = {};
  for (const name of FILE_NAMES) {
    const file = path.join(root, name);
    let text = "";
    try {
      text = readFileSync(file, "utf8");
    } catch {
      continue;
    }
    Object.assign(fromFiles, parseEnv(text));
  }
  for (const [key, value] of Object.entries(fromFiles)) {
    if (process.env[key] === undefined) process.env[key] = value;
  }
}

export function readMarketplaceConfig(
  env: NodeJS.ProcessEnv = process.env,
): MarketplaceConfig {
  const mode = env.MARKETPLACE_MODE?.trim() || "mock";
  if (mode !== "mock" && mode !== "live") {
    throw new Error("MARKETPLACE_MODE muss mock oder live sein");
  }
  const authMode = env.MARKETPLACE_AUTH_MODE?.trim() || "begin";
  if (authMode !== "begin" && authMode !== "legacy") {
    throw new Error("MARKETPLACE_AUTH_MODE muss begin oder legacy sein");
  }
  const mockAuth = env.MARKETPLACE_MOCK_AUTH?.trim() || "authenticated";
  if (mockAuth !== "authenticated" && mockAuth !== "mfa_required") {
    throw new Error("MARKETPLACE_MOCK_AUTH muss authenticated oder mfa_required sein");
  }
  const ttl = Number(env.MARKETPLACE_TOKEN_TTL_MS ?? 20 * 60 * 1000);
  return {
    mode,
    authMode,
    baseUrl: (env.MARKETPLACE_BASE_URL ?? "").trim().replace(/\/+$/, ""),
    username: env.MARKETPLACE_USER ?? "",
    password: env.MARKETPLACE_PASSWORD ?? "",
    marketplaceId: (env.MARKETPLACE_ID ?? "").trim(),
    mfaToken: env.MARKETPLACE_MFA_TOKEN ?? "",
    mfaMethodId: (env.MARKETPLACE_MFA_METHOD_ID ?? "").trim(),
    mockAuth,
    tokenTtlMs: Number.isFinite(ttl) && ttl > 0 ? ttl : 20 * 60 * 1000,
  };
}

export function assertLiveConfig(config: MarketplaceConfig): void {
  if (config.mode !== "live") return;
  if (!config.baseUrl || !config.username || !config.password) {
    throw new Error(
      "Live-Modus braucht MARKETPLACE_BASE_URL, MARKETPLACE_USER und MARKETPLACE_PASSWORD",
    );
  }
}

function parseEnv(text: string): Record<string, string> {
  const result: Record<string, string> = {};
  for (const line of text.split("\n")) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const eq = trimmed.indexOf("=");
    if (eq <= 0) continue;
    const key = trimmed.slice(0, eq).trim();
    let value = trimmed.slice(eq + 1).trim();
    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1);
    }
    result[key] = value;
  }
  return result;
}
