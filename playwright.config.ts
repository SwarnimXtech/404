import { defineConfig, devices } from '@playwright/test';

// Tests run against the real Worker with the real security headers. The AI binding is replaced
// by a stand-in (e2e/worker.ts), because the hosted model needs a Cloudflare account.
export default defineConfig({
  testDir: 'e2e',
  timeout: 60_000,
  fullyParallel: true,
  workers: 3,
  reporter: 'list',
  use: {
    baseURL: 'http://localhost:8788',
    launchOptions: { executablePath: process.env.CHROMIUM_PATH || undefined },
  },
  projects: [
    { name: 'phone', use: { ...devices['Pixel 7'] } },
    { name: 'desktop', use: { viewport: { width: 1366, height: 768 } } },
  ],
  webServer: {
    command: 'npx wrangler d1 migrations apply ds-test --local -c e2e/wrangler.jsonc && npx wrangler dev -c e2e/wrangler.jsonc --port 8788',
    url: 'http://localhost:8788/api/status',
    reuseExistingServer: true,
    timeout: 60_000,
  },
});
