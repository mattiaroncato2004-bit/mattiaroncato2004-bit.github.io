import { readFileSync, existsSync } from 'node:fs';
export const html = () => readFileSync(new URL('../../index.html', import.meta.url), 'utf8');
export function visibleText(h) {
  return h.replace(/<script[\s\S]*?<\/script>/g, ' ').replace(/<style[\s\S]*?<\/style>/g, ' ')
    .replace(/<!--[\s\S]*?-->/g, ' ').replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/&rsquo;/g, '’').replace(/\s+/g, ' ');
}

// words from private applications that must never reach the public site; the list lives outside git
export function privateWords() {
  const f = new URL('../../.superpowers/private-words.txt', import.meta.url);
  return existsSync(f) ? readFileSync(f, 'utf8').split('\n').map(s => s.trim()).filter(Boolean) : [];
}
