import { defineConfig } from '@playwright/test';

// Starts the server the way "npm run live" does, with nothing replaced, and walks one family through it.
export default defineConfig({
  testDir: 'e2e',
  testMatch: 'family.spec.ts',
  grep: /a family: parent signs up/,
  timeout: 120_000,
  reporter: 'list',
  use: {
    baseURL: 'http://localhost:8787',
    viewport: { width: 1366, height: 768 },
    launchOptions: { executablePath: process.env.CHROMIUM_PATH || undefined },
  },
  webServer: { command: 'node scripts/live.mjs', url: 'http://localhost:8787/api/status', timeout: 60_000 },
});
