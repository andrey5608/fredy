/*
 * Copyright (c) 2026 by Christian Kellner.
 * Licensed under Apache-2.0 with Commons Clause and Attribution/Naming Clause
 */

import { test, expect, open } from './support/test.js';

/**
 * The rules of "UI layout and spacing" in AGENTS.md, measured in the running interface. Written
 * after the sidebar's entries, anchors without `box-sizing: border-box`, ran 20px past the sidebar:
 * the stylesheet read fine, only the rendered boxes showed it.
 */

/** Minimum distance, in px, between trailing content and a border or divider. */
const MIN_EDGE_GAP = 8;

/**
 * The sidebar's geometry: its content box, and per entry the row, its icon and its count.
 *
 * @param {import('@playwright/test').Page} page
 */
function measureSidebar(page) {
  return page.evaluate(() => {
    const nav = document.querySelector('.navigate');
    const box = nav.getBoundingClientRect();
    const style = getComputedStyle(nav);
    const border = box.right - parseFloat(style.borderRightWidth);
    const contentRight = border - parseFloat(style.paddingRight);
    const rows = [...nav.querySelectorAll('.navigate__item, .navigate__utility')].map((row) => {
      const r = row.getBoundingClientRect();
      const icon = row.querySelector('.navigate__itemIcon, .navigate__utilityIcon')?.getBoundingClientRect();
      const countEl = row.querySelector('.navigate__itemCount');
      const count = countEl?.getBoundingClientRect();
      return {
        label: row.textContent.trim(),
        right: r.right,
        gapLeft: r.left - box.left,
        gapRight: border - r.right,
        leadingInset: icon ? icon.left - r.left : null,
        trailingInset: count ? r.right - count.right : null,
        countToBorder: count ? border - count.right : null,
        countFigures: countEl ? getComputedStyle(countEl).fontVariantNumeric : null,
      };
    });
    return { border, contentRight, rows };
  });
}

for (const theme of ['dark', 'light']) {
  test.describe(`sidebar spacing (${theme})`, () => {
    test.use({ theme, viewport: { width: 1280, height: 900 } });

    test('keeps every entry inside the sidebar, counts as far from the edge as the icons', async ({ page }) => {
      await open(page, '#/dashboard');
      await expect(page.locator('.navigate__itemCount').first()).toBeVisible();
      const { contentRight, rows } = await measureSidebar(page);

      for (const row of rows) {
        // No tolerance: a row that reaches into the padding is the bug this file was written for.
        expect(row.right, `${row.label} ends inside the sidebar's content box`).toBeLessThanOrEqual(
          contentRight + 0.01,
        );
      }
      const counted = rows.filter((row) => row.trailingInset != null);
      expect(counted.length).toBeGreaterThan(0);
      for (const row of counted) {
        expect(
          Math.abs(row.trailingInset - row.leadingInset),
          `${row.label}: trailing inset = leading inset`,
        ).toBeLessThanOrEqual(1);
        expect(row.countToBorder, `${row.label}: count keeps ${MIN_EDGE_GAP}px from the border`).toBeGreaterThanOrEqual(
          MIN_EDGE_GAP,
        );
        expect(row.countFigures, `${row.label}: count in tabular figures`).toContain('tabular-nums');
      }
    });

    test('centres every cell of the collapsed rail, clear of its edge', async ({ page }) => {
      await open(page, '#/dashboard');
      await page.getByRole('button', { name: 'Collapse sidebar' }).click();
      // The width is animated; a computed width of 64px is the end of the transition.
      await expect(page.locator('.navigate')).toHaveCSS('width', '64px');
      const { rows } = await measureSidebar(page);

      // A 40px cell in a rail whose content box is 39px wide (64 - 2 x 12 - the 1px hairline): it
      // reaches half a pixel into the padding on each side by design, so the rule measured here is
      // the one that matters on screen - centred, and 8px or more from the hairline.
      for (const row of rows) {
        const label = row.label || 'rail cell';
        expect(row.gapRight, `${label} keeps ${MIN_EDGE_GAP}px from the hairline`).toBeGreaterThanOrEqual(MIN_EDGE_GAP);
        expect(Math.abs(row.gapLeft - row.gapRight), `${label} is centred in the rail`).toBeLessThanOrEqual(1);
      }
    });
  });
}

const PAGES = ['#/dashboard', '#/jobs', '#/listings', '#/finance', '#/settings/preferences'];
const SIZES = [
  { name: 'phone', width: 390, height: 844 },
  { name: 'tablet', width: 768, height: 1024 },
  { name: 'desktop', width: 1280, height: 900 },
];

for (const size of SIZES) {
  test.describe(`no sideways scrolling on a ${size.name} (${size.width}px)`, () => {
    test.use({ viewport: { width: size.width, height: size.height } });

    for (const hash of PAGES) {
      test(hash, async ({ page }) => {
        await open(page, hash);
        await page.waitForLoadState('networkidle');
        const overflow = await page.evaluate(
          () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
        );
        expect(overflow, 'page is wider than the window by').toBeLessThanOrEqual(0);
      });
    }
  });
}

test.describe('phone tab bar', () => {
  test.use({ viewport: { width: 390, height: 844 } });

  test('gives every tab a touch target of at least 48px with room between them', async ({ page }) => {
    await open(page, '#/dashboard');
    const tabs = await page.locator('.mobileTabs a, .mobileTabs button').evaluateAll((elements) =>
      elements.map((el) => {
        const r = el.getBoundingClientRect();
        return {
          label: el.textContent.trim() || el.getAttribute('aria-label'),
          width: r.width,
          height: r.height,
          left: r.left,
          right: r.right,
        };
      }),
    );

    expect(tabs.length).toBeGreaterThan(0);
    for (const tab of tabs) {
      expect(tab.height, `${tab.label}: height`).toBeGreaterThanOrEqual(48);
      expect(tab.width, `${tab.label}: width`).toBeGreaterThanOrEqual(48);
    }
    const sorted = [...tabs].sort((a, b) => a.left - b.left);
    for (let i = 1; i < sorted.length; i++) {
      expect(sorted[i].left, `${sorted[i].label} does not overlap ${sorted[i - 1].label}`).toBeGreaterThanOrEqual(
        sorted[i - 1].right - 0.5,
      );
    }
  });
});
