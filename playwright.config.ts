import { defineConfig } from "@playwright/test"

export default defineConfig({
  testDir: "./e2e",
  outputDir: ".codex/playwright",
  reporter: "list",
  timeout: 75_000,
  expect: { timeout: 10_000 },
  workers: 1,
  testIgnore: "**/acceptance/**",
  projects: [
    { name: "desktop", use: { viewport: { width: 1440, height: 900 } } },
    {
      name: "mobile",
      // These flows exercise both viewports in a single session.
      testIgnore: [
        "**/acceptance/**",
        "**/admin.spec.ts",
        "**/workspace-switch.spec.ts",
        "**/tables-orders.spec.ts",
      ],
      use: {
        viewport: { width: 390, height: 844 },
        isMobile: true,
        hasTouch: true,
      },
    },
  ],
  use: {
    baseURL: "http://localhost:4028",
    contextOptions: { reducedMotion: "reduce" },
  },
  webServer: {
    command: "pnpm dev --strictPort",
    url: "http://localhost:4028",
    env: { VITE_API_URL: "http://localhost:3002" },
  },
})
