import { test } from 'node:test';
import assert from 'node:assert/strict';
import { palette, contrast } from '../../js/lib/theme.js';

test('contrast of black on white is 21', () => {
  assert.ok(Math.abs(contrast('#000000', '#ffffff') - 21) < 0.01);
});

test('accents readable in both themes', () => {
  for (const th of ['light', 'dark']) {
    const p = palette(th);
    assert.equal(p.accents.length, 6);
    for (const c of p.accents) assert.ok(contrast(c, p.bg) >= 3, `${th} ${c} ${contrast(c, p.bg).toFixed(2)}`);
    assert.ok(contrast(p.ink, p.bg) >= 12, `${th} ink`);
  }
});

test('light palette is the approved one', () => {
  const p = palette('light');
  assert.equal(p.bg, '#FAFAF8'); assert.equal(p.ink, '#161616'); assert.equal(p.grey, '#aaa69d');
  assert.deepEqual(p.accents, ['#8A2D52', '#B07010', '#55802A', '#2C6E8C', '#5B4A9B', '#D2462A']);
});
