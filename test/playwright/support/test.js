/*
 * Copyright (c) 2026 by Christian Kellner.
 * Licensed under Apache-2.0 with Commons Clause and Attribution/Naming Clause
 */

import { test as base, expect } from '@playwright/test';
import { mockApi } from './mockApi.js';

/**
 * Playwright's `test` with the backend replaced by {@link mockApi} and one rule added: an uncaught
 * exception in the page fails the test, whatever the test itself checks. A page that renders and
 * then throws is broken, even if the element a test looks for is on screen.
 *
 * Options per file: `test.use({ signedIn: false })`, `test.use({ theme: 'light' })`.
 */
export const test = base.extend({
  signedIn: [true, { option: true }],
  theme: ['dark', { option: true }],

  api: [
    async ({ page, signedIn, theme }, use, testInfo) => {
      const api = await mockApi(page, { signedIn, theme });
      const errors = [];
      page.on('pageerror', (error) => errors.push(error.message));
      await use(api);
      // Shown in the report: a request the fixtures do not answer yet, worth a handler when a test
      // starts depending on what it returns.
      for (const request of new Set(api.unmocked))
        testInfo.annotations.push({ type: 'unmocked', description: request });
      expect(errors, 'uncaught exceptions in the page').toEqual([]);
    },
    { auto: true },
  ],
});

export { expect };

/**
 * Open a route of the single page app and wait until the sidebar or the login form is there.
 *
 * @param {import('@playwright/test').Page} page
 * @param {string} hash e.g. `#/dashboard`
 */
export async function open(page, hash) {
  await page.goto(`/${hash}`);
  await page.locator('.navigate, .mobileTabs, .login').first().waitFor();
}
