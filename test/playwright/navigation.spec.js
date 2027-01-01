/*
 * Copyright (c) 2026 by Christian Kellner.
 * Licensed under Apache-2.0 with Commons Clause and Attribution/Naming Clause
 */

import { test, expect, open } from './support/test.js';

const sidebar = (page) => page.getByRole('navigation', { name: 'Main navigation' });

test.describe('sidebar navigation', () => {
  test('opens every main section and marks it as the current one', async ({ page }) => {
    await open(page, '#/dashboard');

    for (const [label, hash, heading] of [
      ['Jobs', '#/jobs', 'Jobs'],
      ['Listings', '#/listings', 'Listings'],
      ['Map', '#/map', 'Map View'],
      ['Financing', '#/finance', 'Financing calculator'],
      ['Overview', '#/dashboard', null],
    ]) {
      const link = sidebar(page).getByRole('link', { name: new RegExp(`^${label}`) });
      await link.click();
      await expect(page).toHaveURL(new RegExp(`${hash}$`));
      await expect(link).toHaveClass(/navigate__item--active/);
      if (heading) await expect(page.getByRole('heading', { name: heading, level: 1 })).toBeVisible();
    }
  });

  test('shows the number of jobs and active listings next to their entries', async ({ page }) => {
    await open(page, '#/dashboard');

    await expect(sidebar(page).getByRole('link', { name: /^Jobs/ })).toContainText('3');
    await expect(sidebar(page).getByRole('link', { name: /^Listings/ })).toContainText('408');
  });

  test('opens the form for a new job from the jobs page', async ({ page }) => {
    await open(page, '#/jobs');

    await page
      .getByRole('button', { name: /new job/i })
      .first()
      .click();
    await expect(page).toHaveURL(/#\/jobs\/new$/);
  });

  test('collapses the sidebar to a rail and expands it again', async ({ page }) => {
    await open(page, '#/dashboard');
    const nav = page.locator('.navigate');

    await page.getByRole('button', { name: 'Collapse sidebar' }).click();
    await expect(nav).toHaveClass(/navigate--collapsed/);
    await expect(nav).toHaveCSS('width', '64px');

    await page.getByRole('button', { name: /expand sidebar/i }).click();
    await expect(nav).not.toHaveClass(/navigate--collapsed/);
  });
});
