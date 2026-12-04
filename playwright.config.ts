import { defineConfig } from "@playwright/test";

// e2e contra o build web de produção (npm run build:web). A API é interceptada nos testes (e2e/api.ts).
export default defineConfig({
  testDir: "./e2e",
  timeout: 45_000,
  expect: { timeout: 10_000 },
  workers: 3,
  fullyParallel: true,
  use: { baseURL: "http://localhost:4173", channel: "chrome", trace: "retain-on-failure" },
  projects: [
    { name: "web-largo", use: { viewport: { width: 1280, height: 800 } } },
    { name: "celular", use: { viewport: { width: 390, height: 780 }, hasTouch: true } },
  ],
  webServer: { command: "node e2e/servir.mjs", url: "http://localhost:4173", reuseExistingServer: true },
});
