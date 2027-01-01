/*
 * Copyright (c) 2026 by Christian Kellner.
 * Licensed under Apache-2.0 with Commons Clause and Attribution/Naming Clause
 */

import { test, expect, open } from './support/test.js';
import { PASSWORD, USER } from './support/fixtures.js';

test.use({ signedIn: false });

test.describe('sign in', () => {
  test('sends a visitor without a session to the sign-in form', async ({ page }) => {
    await open(page, '#/dashboard');

    await expect(page).toHaveURL(/#\/login$/);
    await expect(page.getByRole('heading', { name: 'Sign in' })).toBeVisible();
  });

  test('says so when the password is wrong, and stays on the form', async ({ page }) => {
    await open(page, '#/login');

    await page.getByRole('textbox', { name: 'Username' }).fill(USER.username);
    await page.getByRole('textbox', { name: 'Password' }).fill('wrong');
    await page.getByRole('button', { name: 'Login', exact: true }).click();

    await expect(page.getByRole('alert')).toContainText('Login unsuccessful');
    await expect(page).toHaveURL(/#\/login$/);
  });

  test('opens the overview after a correct sign-in', async ({ page }) => {
    await open(page, '#/login');

    await page.getByRole('textbox', { name: 'Username' }).fill(USER.username);
    await page.getByRole('textbox', { name: 'Password' }).fill(PASSWORD);
    await page.getByRole('button', { name: 'Login', exact: true }).click();

    await expect(page).toHaveURL(/#\/dashboard$/);
    await expect(page.getByRole('navigation', { name: 'Main navigation' })).toBeVisible();
  });
});
