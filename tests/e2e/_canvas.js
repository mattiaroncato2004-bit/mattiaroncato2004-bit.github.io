// count non-transparent pixels of #stage (or any canvas) inside a CSS-pixel box or circle
export async function inkCount(page, sel, shape) {
  return page.evaluate(([sel, shape]) => {
    const c = document.querySelector(sel), k = c.width / c.getBoundingClientRect().width, ctx = c.getContext('2d');
    const r = c.getBoundingClientRect();
    const [x, y, w, h] = shape.r ? [shape.x - shape.r, shape.y - shape.r, 2 * shape.r, 2 * shape.r] : [shape.x, shape.y, shape.w, shape.h];
    const d = ctx.getImageData(Math.round((x - r.left) * k), Math.round((y - r.top) * k), Math.round(w * k), Math.round(h * k)).data;
    let n = 0;
    for (let i = 0; i < d.length; i += 4) {
      if (shape.r) { const px = (i / 4) % Math.round(w * k), py = Math.floor(i / 4 / Math.round(w * k)); if (Math.hypot(px - shape.r * k, py - shape.r * k) > shape.r * k) continue; }
      if (d[i + 3] > 40) n++;
    }
    return n;
  }, [sel, shape]);
}
