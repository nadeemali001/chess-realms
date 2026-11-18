import { defineConfig } from '@playwright/test';

/**
 * End-to-end tests through the real UI. Uses the installed Google Chrome (channel "chrome"), so no
 * Playwright browser download is needed; CI can switch to the bundled Chromium.
 */
export default defineConfig({
  testDir: './e2e',
  timeout: 60_000,
  fullyParallel: false,
  reporter: [['list']],
  use: {
    baseURL: process.env.E2E_BASE_URL ?? 'http://localhost:3000',
    channel: process.env.CI ? undefined : 'chrome',
    headless: true,
    viewport: { width: 1400, height: 860 },
  },
  webServer: {
    command: 'pnpm dev',
    url: 'http://localhost:3000',
    reuseExistingServer: true,
    timeout: 120_000,
  },
});
