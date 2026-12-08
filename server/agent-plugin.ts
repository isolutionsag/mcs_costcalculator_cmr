import type { IncomingMessage, ServerResponse } from "node:http";
import { loadEnv, type Plugin } from "vite";

const ENV_KEYS = [
  "AZURE_OPENAI_ENDPOINT",
  "AZURE_OPENAI_API_KEY",
  "AZURE_OPENAI_DEPLOYMENT",
  "AZURE_OPENAI_API_VERSION",
  "ENTRA_TENANT_ID",
  "ENTRA_CLIENT_ID",
  "ENTRA_CLIENT_SECRET",
  "ENTRA_REDIRECT_URI",
] as const;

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
              server.config.logger.error(
                err instanceof Error ? err.message : "live_failed",
              );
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
            server.config.logger.error(
              err instanceof Error ? err.message : "agent_failed",
            );
          }
        })();
      });
    },
  };
}
