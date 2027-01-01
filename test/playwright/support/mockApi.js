/*
 * Copyright (c) 2026 by Christian Kellner.
 * Licensed under Apache-2.0 with Commons Clause and Attribution/Naming Clause
 */

import {
  DASHBOARD,
  FINANCE_SUMMARY,
  GENERAL_SETTINGS,
  JOBS,
  LISTINGS_TABLE,
  PASSWORD,
  PROVIDERS,
  USER,
  VERSION,
  userSettings,
} from './fixtures.js';

/**
 * @typedef {Object} MockApiOptions
 * @property {boolean} [signedIn=true] Whether the browser starts with a session.
 * @property {'dark'|'light'} [theme='dark'] The theme the user settings answer with.
 */

/**
 * Answer every `/api` request of the page from the fixtures, so the interface runs without a backend
 * and without a database: the built frontend is served by `vite preview`, and nothing it asks for
 * leaves the browser.
 *
 * A request no handler knows is answered 404 and recorded in `unmocked`, so a test can tell a page
 * that asked for something new from one that broke.
 *
 * @param {import('@playwright/test').Page} page
 * @param {MockApiOptions} [options]
 * @returns {Promise<{unmocked: string[], state: {signedIn: boolean}}>}
 */
export async function mockApi(page, { signedIn = true, theme = 'dark' } = {}) {
  const state = { signedIn };
  const unmocked = [];

  /** @type {Record<string, (request: import('@playwright/test').Request) => {status?: number, body?: any}>} */
  const handlers = {
    'GET /api/login/user': () => (state.signedIn ? { body: USER } : { status: 401, body: {} }),
    'POST /api/login': (request) => {
      const { username, password } = request.postDataJSON() ?? {};
      if (username !== USER.username || password !== PASSWORD) return { status: 401, body: {} };
      state.signedIn = true;
      return { body: {} };
    },
    'POST /api/login/logout': () => {
      state.signedIn = false;
      return { body: {} };
    },
    'GET /api/jobs': () => ({ body: JOBS }),
    'GET /api/jobs/provider': () => ({ body: PROVIDERS }),
    'GET /api/jobs/shareableUserList': () => ({ body: [] }),
    'GET /api/jobs/notificationAdapter': () => ({ body: [] }),
    'GET /api/admin/generalSettings': () => ({ body: GENERAL_SETTINGS }),
    'GET /api/user/settings': () => ({ body: userSettings(theme) }),
    'GET /api/finance/profile-summary': () => ({ body: FINANCE_SUMMARY }),
    'GET /api/version': () => ({ body: VERSION }),
    'GET /api/version/releases': () => ({ body: [] }),
    'GET /api/tracking/trackingPois': () => ({ body: {} }),
    'POST /api/tracking/poi': () => ({ body: {} }),
    'GET /api/tour': () => ({ body: { status: 'done', offer: false, jobId: null, listingId: null, canReset: true } }),
    'GET /api/debug/active': () => ({ body: { enabled: false } }),
    'GET /api/dashboard': () => ({ body: DASHBOARD }),
    'GET /api/listings/table': () => ({ body: LISTINGS_TABLE }),
  };

  await page.route('**/api/**', async (route) => {
    const request = route.request();
    const { pathname } = new URL(request.url());

    // Job status pushes. An empty stream: the page opens it, gets nothing and that is all.
    if (pathname === '/api/jobs/events') {
      return route.fulfill({ status: 200, contentType: 'text/event-stream', body: '' });
    }

    const handler = handlers[`${request.method()} ${pathname}`];
    if (handler == null) {
      unmocked.push(`${request.method()} ${pathname}`);
      return route.fulfill({ status: 404, contentType: 'application/json', body: '{}' });
    }
    const { status = 200, body = {} } = handler(request);
    return route.fulfill({ status, contentType: 'application/json', body: JSON.stringify(body) });
  });

  return { unmocked, state };
}
