import type { IncomingMessage, ServerResponse } from "node:http";
import { loadEnv, type Plugin } from "vite";
import { redactSecrets } from "../lib/live/redact.ts";

const ENV_KEYS = [
  "AZURE_OPENAI_ENDPOINT",
  "AZURE_OPENAI_API_KEY",
  "AZURE_OPENAI_DEPLOYMENT",
  "AZURE_OPENAI_CHAT_DEPLOYMENT",
  "AZURE_OPENAI_WHISPER_DEPLOYMENT",
  "AZURE_OPENAI_API_VERSION",
  "ENTRA_TENANT_ID",
  "ENTRA_CLIENT_ID",
  "ENTRA_CLIENT_SECRET",
  "ENTRA_REDIRECT_URI",
] as const;

function logged(err: unknown): string {
  const message = err instanceof Error ? err.message : "failed";
  const secret = process.env.AZURE_OPENAI_API_KEY ?? "";
  return redactSecrets(message, secret ? [secret] : []);
}

function applyServerEnv(env: Record<string, string>) {
  for (const key of ENV_KEYS) {
    if (env[key]) process.env[key] = env[key];
  }
}

/** Azure-Aufruf nur im Dev-Server. Der Schlüssel bleibt aus dem Browser. */
export function agentApiPlugin(): Plugin {
  return {
    name: "mcs-agent-api",
    configureServer(server) {
      applyServerEnv(loadEnv(server.config.mode, server.config.root, ""));

      server.middlewares.use((req, res, next) => {
        const url = req.url?.split("?")[0];
        if (url === "/api/preisabgleich" && req.method === "POST") {
          void (async () => {
            try {
              const loaded = (await server.ssrLoadModule(
                "/server/marketplace/sync.ts",
              )) as {
                runStoredPreisabgleich: () => Promise<{
                  updated: unknown[];
                  unchanged: unknown[];
                  missing: unknown[];
                  errors: unknown[];
                }>;
              };
              const result = await loaded.runStoredPreisabgleich();
              res.statusCode = result.errors.length > 0 ? 502 : 200;
              res.setHeader("content-type", "application/json; charset=utf-8");
              res.end(
                JSON.stringify({
                  updated: result.updated.length,
                  unchanged: result.unchanged.length,
                  missing: result.missing.length,
                  errors: result.errors.length,
                }),
              );
            } catch (err) {
              if (!res.writableEnded) {
                res.statusCode = 500;
                res.setHeader("content-type", "application/json; charset=utf-8");
                res.end(
                  JSON.stringify({ message: "Preisabgleich fehlgeschlagen." }),
                );
              }
              server.config.logger.error(logged(err));
            }
          })();
          return;
        }

        if (url === "/api/transcribe" && req.method === "POST") {
          void (async () => {
            try {
              const loaded = (await server.ssrLoadModule("/server/whisper.ts")) as {
                handleTranscribeRequest: (
                  req: IncomingMessage,
                  res: ServerResponse,
                ) => Promise<void>;
              };
              await loaded.handleTranscribeRequest(req, res);
            } catch (err) {
              if (!res.writableEnded) {
                res.statusCode = 500;
                res.setHeader("content-type", "application/json; charset=utf-8");
                res.end(
                  JSON.stringify({ message: "Transkription fehlgeschlagen." }),
                );
              }
              server.config.logger.error(logged(err));
            }
          })();
          return;
        }

        if (url?.startsWith("/api/live")) {
          void (async () => {
            try {
              const loaded = (await server.ssrLoadModule(
                "/server/live-handler.ts",
              )) as {
                handleLiveRequest: (
                  req: IncomingMessage,
                  res: ServerResponse,
                ) => Promise<void>;
              };
              await loaded.handleLiveRequest(req, res);
            } catch (err) {
              if (!res.writableEnded) {
                res.statusCode = 500;
                res.setHeader("content-type", "application/json; charset=utf-8");
                res.end(
                  JSON.stringify({
                    message: "Die Live-Verbindung ist fehlgeschlagen.",
                  }),
                );
              }
            server.config.logger.error(logged(err));
            }
          })();
          return;
        }

        if (url === "/api/presales/discovery" && req.method === "POST") {
          void (async () => {
            try {
              const loaded = (await server.ssrLoadModule(
                "/server/presales-handler.ts",
              )) as {
                handlePresalesRequest: (
                  req: IncomingMessage,
                  res: ServerResponse,
                ) => Promise<void>;
              };
              await loaded.handlePresalesRequest(req, res);
            } catch (err) {
              if (!res.writableEnded) {
                res.statusCode = 500;
                res.setHeader("content-type", "application/json; charset=utf-8");
                res.end(
                  JSON.stringify({ message: "Agent-Aufruf fehlgeschlagen." }),
                );
              }
              server.config.logger.error(logged(err));
            }
          })();
          return;
        }

        if (url !== "/api/agent" || req.method !== "POST") {
          next();
          return;
        }

        void (async () => {
          try {
            const loaded = (await server.ssrLoadModule(
              "/server/agent-handler.ts",
            )) as {
              handleAgentRequest: (
                req: IncomingMessage,
                res: ServerResponse,
              ) => Promise<void>;
            };
            await loaded.handleAgentRequest(req, res);
          } catch (err) {
            if (!res.writableEnded) {
              res.statusCode = 500;
              res.setHeader("content-type", "application/json; charset=utf-8");
              res.end(
                JSON.stringify({ message: "Agent-Aufruf fehlgeschlagen." }),
              );
            }
            server.config.logger.error(logged(err));
          }
        })();
      });
    },
  };
}
