import { existsSync, readFileSync, readdirSync, statSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { redactSecrets } from "./redact";
import { transcribeAudio } from "../../server/whisper";

const ROOT = path.resolve(import.meta.dirname, "../..");

function resolveImport(fromFile: string, spec: string): string | null {
  const target = spec.startsWith("@/")
    ? path.join(ROOT, spec.slice(2))
    : spec.startsWith(".")
      ? path.resolve(path.dirname(fromFile), spec)
      : "";
  if (!target) return null;
  const candidates = [
    target,
    `${target}.ts`,
    `${target}.tsx`,
    path.join(target, "index.ts"),
    path.join(target, "index.tsx"),
  ];
  return candidates.find((candidate) => existsSync(candidate) && statSync(candidate).isFile()) ?? null;
}

function clientModules(entry: string): string[] {
  const seen = new Set<string>();
  const queue = [entry];
  const patterns = [
    /from\s+["']([^"']+)["']/g,
    /import\s*\(\s*["']([^"']+)["']\s*\)/g,
    /import\s+["']([^"']+)["']/g,
  ];
  while (queue.length > 0) {
    const file = queue.pop();
    if (!file || seen.has(file) || !existsSync(file)) continue;
    seen.add(file);
    const text = readFileSync(file, "utf8");
    for (const pattern of patterns) {
      pattern.lastIndex = 0;
      for (const match of text.matchAll(pattern)) {
        const next = resolveImport(file, match[1]);
        if (next) queue.push(next);
      }
    }
  }
  return [...seen];
}

describe("Schlüssel bleibt auf dem Server", () => {
  it("entfernt den Schlüssel aus Logzeilen", () => {
    const secret = "local-test-key-9f3a2c";
    const logged = redactSecrets(
      `Fehler api-key: ${secret} blieb in ${secret} stehen`,
      [secret],
    );
    expect(logged).not.toContain(secret);
    expect(logged).toContain("[redacted]");
  });

  it("schreibt den Schlüssel weder ins Whisper-Log noch in die Antwort", async () => {
    const secret = "local-test-key-9f3a2c";
    const logs: string[] = [];
    const result = await transcribeAudio({
      body: Buffer.from("audio"),
      contentType: "audio/webm",
      env: {
        AZURE_OPENAI_ENDPOINT: "https://example.openai.azure.com/openai/v1",
        AZURE_OPENAI_API_KEY: secret,
        AZURE_OPENAI_WHISPER_DEPLOYMENT: "whisper",
        AZURE_OPENAI_API_VERSION: "2025-04-01-preview",
      },
      log: (message) => logs.push(message),
      fetchImpl: async (url, init) => {
        expect(String(url)).toBe(
          "https://example.openai.azure.com/openai/deployments/whisper/audio/transcriptions?api-version=2025-04-01-preview",
        );
        expect(String(url)).not.toContain(secret);
        const headers = new Headers(init?.headers);
        expect(headers.get("api-key")).toBe(secret);
        const form = init?.body as FormData;
        expect(form.get("language")).toBe("de");
        expect(form.get("response_format")).toBe("text");
        throw new Error(`upstream failed api-key: ${secret}`);
      },
    });
    const rendered = `${logs.join("\n")}\n${JSON.stringify(result.body)}`;
    expect(rendered).not.toContain(secret);
    expect(result.status).toBe(502);
  });

  it("taucht in keinem Client-Modul und nicht in der Beispielumgebung auf", () => {
    const modules = clientModules(path.join(ROOT, "src/main.tsx"));
    const offenders = modules.filter((file) => {
      const text = readFileSync(file, "utf8");
      return (
        text.includes("AZURE_OPENAI_API_KEY") ||
        text.includes("VITE_AZURE_OPENAI") ||
        file.endsWith(`${path.sep}server${path.sep}whisper.ts`)
      );
    });
    expect(offenders).toEqual([]);

    const example = readFileSync(path.join(ROOT, ".env.example"), "utf8");
    expect(example).toContain("AZURE_OPENAI_API_KEY=\n");
    expect(example).not.toMatch(/AZURE_OPENAI_API_KEY=\S/);

    const vite = readFileSync(path.join(ROOT, "vite.config.ts"), "utf8");
    expect(vite).toContain('envPrefix: "VITE_"');
    expect(vite).not.toContain("AZURE_OPENAI_API_KEY");

    const clientDirs = ["src", "components", "lib/live"];
    for (const dir of clientDirs) {
      for (const file of walk(path.join(ROOT, dir))) {
        const text = readFileSync(file, "utf8");
        expect(text, file).not.toContain("AZURE_OPENAI_API_KEY");
        expect(text, file).not.toContain("VITE_AZURE_OPENAI");
      }
    }
  });
});

function walk(dir: string, out: string[] = []): string[] {
  for (const name of readdirSync(dir)) {
    const full = path.join(dir, name);
    if (statSync(full).isDirectory()) walk(full, out);
    else if (/\.(ts|tsx)$/.test(name) && !name.endsWith(".test.ts")) out.push(full);
  }
  return out;
}
