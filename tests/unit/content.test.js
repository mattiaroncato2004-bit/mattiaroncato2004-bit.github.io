import { test } from 'node:test';
import assert from 'node:assert/strict';
import { html, visibleText, privateWords } from './_text.js';

test('contacts present, no phone', () => {
  const h = html(), text = visibleText(h);
  for (const s of ['mailto:mattiaroncato2004@gmail.com', 'https://www.linkedin.com/in/mattiaroncato', 'https://github.com/mattiaroncato2004-bit', 'files/Mattia-Roncato-CV.pdf', 'files/Roncato-2026-Closing-the-Say-Do-Gap.pdf'])
    assert.ok(h.includes(s), s);
  assert.doesNotMatch(text, /\+39|\b3\d{2}\s?\d{3}\s?\d{4}\b/);
});

test('copy rules', () => {
  const text = visibleText(html());
  assert.doesNotMatch(text, /unpaid/i);
  assert.doesNotMatch(text, /—/);
  assert.doesNotMatch(text, /;/);
  assert.doesNotMatch(text, /work(ing)? (with|for) (FANUC|NIO)/i);
  assert.doesNotMatch(text, /VILLORBA/);
  for (const w of privateWords()) assert.ok(!text.includes(w), 'private word on the page');
  assert.match(text, /Available Jan–May 2027/);
});

test('sections and canvases', () => {
  const h = html();
  for (const id of ['hero', 'experiment', 'method', 'work', 'about', 'contact', 'stage', 'ring', 'sk-plico', 'sk-mantide', 'q-name', 'q-text', 'loop-note'])
    assert.match(h, new RegExp(`id="${id}"`), id);
});
