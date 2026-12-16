import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import { copilotManagedRuntime } from "@microsoft/cmr-apps-vite-plugin";
import { agentApiPlugin } from "./server/agent-plugin.ts";
import { importLogPlugin } from "./server/import-log-plugin.ts";

export default defineConfig({
  envPrefix: "VITE_",
  plugins: [react(), tailwindcss(), copilotManagedRuntime(), agentApiPlugin(), importLogPlugin()],
  resolve: {
    alias: {
      "@": new URL("./", import.meta.url).pathname,
    },
  },
  server: {
    port: 3000,
  },
});
