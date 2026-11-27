// The key phrase of a question, in its colour, with a marker underline that draws itself.
export function splitKey(question, key) {
  const at = question.indexOf(key);
  return at < 0 ? [question, '', ''] : [question.slice(0, at), key, question.slice(at + key.length)];
}

export function renderKeyword(el, question, key, colour) {
  const [before, k, after] = splitKey(question, key);
  el.textContent = '';
  el.append(before);
  const span = document.createElement('span'); span.className = 'kw-mark'; span.style.color = colour; span.textContent = k;
  el.append(span, after);
  underline(span, colour);
}

// a marker stroke under a span: thick at the start, thin at the end, slightly rising; it draws itself
export function underline(span, colour) {
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  span.classList.add('kw-mark'); span.append(svg);
  requestAnimationFrame(() => {
    const W = span.offsetWidth + 10, H = 16, top = [], bot = [];
    for (let j = 0; j <= 40; j++) { const t = j / 40, x = 2 + t * W, y = 10 - 3.5 * t + 1.2 * Math.sin(Math.PI * t), w = (3.4 * (1 - t) + 0.6) / 2; top.push([x, y - w]); bot.push([x, y + w]); }
    const pts = top.concat(bot.reverse()).map(p => p[0].toFixed(1) + ' ' + p[1].toFixed(1));
    svg.setAttribute('width', W + 4); svg.setAttribute('height', H); svg.setAttribute('viewBox', `0 0 ${W + 4} ${H}`);
    const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    path.setAttribute('d', 'M' + pts.join(' L') + ' Z'); path.setAttribute('fill', colour); svg.append(path);
    svg.style.clipPath = 'inset(0 100% 0 0)'; svg.getBoundingClientRect();
    svg.style.transition = 'clip-path .8s cubic-bezier(.6,0,.2,1) .35s'; svg.style.clipPath = 'inset(0 0 0 0)';
  });
}
