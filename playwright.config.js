/*
 * Copyright (c) 2026 by Christian Kellner.
 * Licensed under Apache-2.0 with Commons Clause and Attribution/Naming Clause
 */

// Browser tests of the interface, without a backend and without a database: the built frontend is
// served by `vite preview`, and every `/api` request is answered in the browser from fixtures
// (test/playwright/support/mockApi.js). Run with `pnpm test:e2e`; the first run needs
// `pnpm exec playwright install chromium`.
import { defineConfig, devices } from '@playwright/test';

// Not Vite's default 4173: another project's preview on that port was taken for Fredy's and every
// test ran against the wrong application.
const PORT = Number(process.env.E2E_PORT) || 4791;
const CI = Boolean(process.env.CI);

export default defineConfig({
  testDir: './test/playwright',
  timeout: 30 * 1000,
  expect: { timeout: 10 * 1000 },
  fullyParallel: true,
  forbidOnly: CI,
  retries: CI ? 1 : 0,
  reporter: CI ? [['list'], ['html', { open: 'never' }]] : [['list']],
  use: {
    baseURL: `http://localhost:${PORT}`,
    headless: true,
    locale: 'en-US',
    timezoneId: 'Europe/Berlin',
    screenshot: 'only-on-failure',
    trace: 'retain-on-failure',
  },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
  webServer: {
    // The same bundle production serves, not the dev server: a build error fails the run too.
    command: `pnpm build:frontend && pnpm exec vite preview --port ${PORT} --strictPort`,
    url: `http://localhost:${PORT}`,
    // Never someone else's server: a busy port fails the run instead.
    reuseExistingServer: false,
    timeout: 180 * 1000,
  },
});
