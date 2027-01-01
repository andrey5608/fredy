/*
 * Copyright (c) 2026 by Christian Kellner.
 * Licensed under Apache-2.0 with Commons Clause and Attribution/Naming Clause
 */

import { describe, it, expect } from 'vitest';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import less from 'less';

const uiSrc = path.join(path.dirname(fileURLToPath(import.meta.url)), '../../ui/src');

/** Every stylesheet of the interface. */
function lessFiles(dir = uiSrc) {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) return lessFiles(full);
    return entry.name.endsWith('.less') ? [full] : [];
  });
}

/** Whether a `padding` / `padding-left|right|inline` value adds anything on the left or right. */
function padsHorizontally(property, value) {
  const parts = value.trim().split(/\s+/);
  const isZero = (part) => /^0(px|rem|em)?$/.test(part);
  if (property !== 'padding') return !isZero(parts[0]);
  const horizontal = parts.length === 1 ? [parts[0]] : parts.length === 4 ? [parts[1], parts[3]] : [parts[1]];
  return horizontal.some((part) => !isZero(part));
}

/** Whether a `border` / `border-left|right` value draws a line with a width. */
function bordersHorizontally(value) {
  return !/\bnone\b|^0(px)?\b/.test(value.trim());
}

/**
 * The rules of compiled CSS that take the full width of their parent and add padding or a border on
 * the sides without `box-sizing: border-box`.
 *
 * @param {string} css
 * @param {string} label Prefixed to every finding, e.g. the stylesheet's path.
 * @returns {string[]}
 */
function overflowingRules(css, label) {
  const found = [];
  for (const [, selector, body] of css.replace(/\/\*[\s\S]*?\*\//g, '').matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
    if (selector.trim().startsWith('@') || !/(^|[;\s])width:\s*100%/.test(body)) continue;
    if (/box-sizing:\s*border-box/.test(body)) continue;
    const declarations = [
      ...body.matchAll(/(?:^|[;\s])(padding(?:-left|-right|-inline)?|border(?:-left|-right)?):\s*([^;]+)/g),
    ];
    const widens = declarations.some(([, property, value]) =>
      property.startsWith('padding') ? padsHorizontally(property, value) : bordersHorizontally(value),
    );
    if (widens) found.push(`${label}: ${selector.trim().replace(/\s+/g, ' ')}`);
  }
  return found;
}

/** @param {string} file */
async function overflowingRulesOf(file) {
  const { css } = await less.render(fs.readFileSync(file, 'utf8'), { filename: file });
  return overflowingRules(css, path.relative(uiSrc, file));
}

/**
 * `width: 100%` plus side padding or a border is wider than its parent unless the element is sized
 * border-box. A `<button>` is by default, so the rule looked right until the sidebar entries became
 * anchors: they ran 20px past the sidebar, the active row slid under its edge and the counts sat 2px
 * from the hairline. There is no global reset, so every such rule says it itself.
 */
describe('box sizing', () => {
  it('sizes every full-width rule with side padding or a border as border-box', async () => {
    const offenders = (await Promise.all(lessFiles().map(overflowingRulesOf))).flat();
    expect(offenders).toEqual([]);
  });

  it('catches the case it is written for, and lets the fixed and the harmless ones pass', async () => {
    const { css } = await less.render(`
      .anchor { width: 100%; padding: 0 10px; }
      .framed { width: 100%; border: 1px solid red; }
      .fixed { box-sizing: border-box; width: 100%; padding: 0 10px; }
      .vertical { width: 100%; padding: 8px 0; }
      .half { width: 50%; padding: 0 10px; }
    `);
    expect(overflowingRules(css, 'probe')).toEqual(['probe: .anchor', 'probe: .framed']);
  });
});
