import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    // The MCP client imports @opentelemetry/api, whose browser build leaves out file extensions. Node cannot load
    // that on its own, so Vite resolves these packages.
    server: { deps: { inline: [/@opentelemetry/, /@modelcontextprotocol/, /@tensorpass/] } },
  },
});
