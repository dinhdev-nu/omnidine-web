import { defineConfig } from "@playwright/test"
import base from "./playwright.config"

export default defineConfig({
  ...base,
  testDir: "./e2e/acceptance",
  testIgnore: [],
  timeout: 120_000,
  projects: [
    { name: "desktop", use: { viewport: { width: 1440, height: 900 } } },
  ],
  webServer: {
    command:
      "pnpm exec vite build --outDir .codex/acceptance && pnpm preview --outDir .codex/acceptance --port 4028 --strictPort",
    url: "http://localhost:4028",
    env: { VITE_API_URL: "http://localhost:3002" },
    timeout: 120_000,
  },
})
