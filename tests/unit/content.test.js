import { test } from 'node:test';
import assert from 'node:assert/strict';
import { html, visibleText, privateWords } from './_text.js';

test('contacts present, phone next to the email (Mattia, 30/11)', () => {
  const h = html(), text = visibleText(h);
  for (const s of ['mailto:mattiaroncato2004@gmail.com', 'href="tel:+393703470301"', 'https://www.linkedin.com/in/mattiaroncato', 'https://github.com/mattiaroncato2004-bit', 'files/Mattia-Roncato-CV.pdf', 'files/Roncato-2026-Closing-the-Say-Do-Gap.pdf'])
    assert.ok(h.includes(s), s);
  assert.match(text, /Phone \+39 370 347 0301/);
  assert.ok(h.indexOf('tel:') > h.indexOf('mailto:') && h.indexOf('tel:') < h.indexOf('linkedin.com/in'), 'phone right after the email');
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

test('about leads with distribution, MMA stays a minor line', () => {
  const h = html(), about = visibleText(h.slice(h.indexOf('id="about"'), h.indexOf('id="contact"')));
  assert.match(about, /As AI makes building faster, distribution becomes the edge/);
  assert.doesNotMatch(about, /universal basic income/);
  assert.match(about, /MMA/);
  assert.ok(about.indexOf('MMA') > about.indexOf('New York'), 'MMA comes last, as a minor line');
});

test('Plico has a demo video, as Mantide has a live demo', async () => {
  const { existsSync, statSync } = await import('node:fs');
  const h = html(), plico = h.slice(h.indexOf('id="w-plico"'), h.indexOf('id="w-mantide"'));
  assert.match(plico, /<p class="links"><a class="link" href="files\/plico-demo\.mp4">Watch the demo<\/a><\/p>/);
  const f = new URL('../../files/plico-demo.mp4', import.meta.url);
  assert.ok(existsSync(f), 'files/plico-demo.mp4');
  assert.ok(statSync(f).size < 25e6, 'small enough for a phone');
});

test('the opening says in one line what Mattia brings, in his CV words', () => {
  const h = html(), hero = visibleText(h.slice(h.indexOf('id="hero"'), h.indexOf('id="experiment"')));
  assert.match(hero, /Growth and product marketing, from customer interviews to a story that works\./);
});

test('there is one experiment, so it has no number and the menu says it in the singular', () => {
  const h = html();
  assert.match(h, /<a href="#experiment">Experiment<\/a>/);
  assert.match(h, /<p class="label">The say–do gap<\/p>/);
  assert.doesNotMatch(h, /Exp\. 0\d/);
});

test('the paper link stands alone, without the working-paper version line', () => {
  const h = html();
  assert.match(h, /<p class="method-foot"><a class="link" href="files\/Roncato-2026-Closing-the-Say-Do-Gap\.pdf">Read the paper<\/a><\/p>/);
  assert.doesNotMatch(h, /Working paper v2/);
});
