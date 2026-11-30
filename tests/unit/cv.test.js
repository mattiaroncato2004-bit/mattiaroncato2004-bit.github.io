import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { privateWords } from './_text.js';

const LIB = new URL('../../.superpowers/pylib', import.meta.url).pathname;
const PDF = new URL('../../files/Mattia-Roncato-CV.pdf', import.meta.url).pathname;

test('the public CV is the generic one', { skip: !existsSync(LIB) && 'pypdf not installed in .superpowers/pylib' }, () => {
  assert.ok(existsSync(PDF), 'files/Mattia-Roncato-CV.pdf missing');
  const out = execFileSync('python3', ['-I', '-c', `import sys; sys.path.insert(0, ${JSON.stringify(LIB)}); import pypdf; r = pypdf.PdfReader(${JSON.stringify(PDF)}); print(len(r.pages)); print(' '.join((p.extract_text() or '') for p in r.pages))`], { encoding: 'utf8' });
  const [pages, ...rest] = out.split('\n'), text = rest.join(' ').replace(/\s+/g, ' ');
  assert.equal(pages, '1');
  assert.match(text, /Open to New York, San Francisco and Europe/);
  assert.match(text, /Available Jan–May 2027/);
  for (const bad of [/unpaid/i, /\+39/, /universal basic income/]) assert.doesNotMatch(text, bad);
  assert.match(text, /As AI makes building faster, distribution becomes the edge/);   // the About matches the site (30/11)
  assert.match(text, /In my free time I train MMA/);
  for (const w of privateWords()) assert.ok(!text.includes(w), 'private word in the CV');
});
