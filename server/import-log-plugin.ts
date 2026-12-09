import type { IncomingMessage, ServerResponse } from "node:http";
import type { Plugin } from "vite";

const logs: string[] = [];

function send(res: ServerResponse, status: number, body: string) {
  res.statusCode = status;
  res.setHeader("content-type", "application/json; charset=utf-8");
  res.end(body);
}

function readBody(req: IncomingMessage): Promise<string> {
  return new Promise((resolve, reject) => {
    const chunks: Buffer[] = [];
    req.on("data", (chunk: Buffer) => chunks.push(chunk));
    req.on("end", () => resolve(Buffer.concat(chunks).toString("utf8")));
    req.on("error", reject);
  });
}

/** Nimmt den Fortschritt des einmaligen Produktimports entgegen, solange ms app dev läuft. */
export function importLogPlugin(): Plugin {
  return {
    name: "mcs-import-log",
    configureServer(server) {
      server.middlewares.use("/api/dev/produkt-import", (req, res, next) => {
        if (req.method === "GET") {
          send(res, 200, JSON.stringify({ logs }));
          return;
        }
        if (req.method !== "POST") {
          next();
          return;
        }
        void readBody(req).then((body) => {
          logs.push(body);
          send(res, 200, "{\"ok\":true}");
        });
      });
    },
  };
}
