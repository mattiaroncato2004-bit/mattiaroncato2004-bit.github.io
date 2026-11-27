// synthetic grey images for tests: {width, height, data: RGBA}
export function image(w, h, fn) {
  const data = new Uint8ClampedArray(w * h * 4);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const v = fn(x, y), k = (y * w + x) * 4; data[k] = data[k + 1] = data[k + 2] = v; data[k + 3] = 255; }
  return { width: w, height: h, data };
}
// a disc of radius 30 at the centre of a 120x120 image on a flat background B
export const disc = B => image(120, 120, (x, y) => Math.hypot(x - 60, y - 60) <= 30 ? (B > 128 ? 30 : 220) : B);
// a head-and-shoulders shape: grey wall 150, dark hair cap, bright face, dark shirt
export const photoLike = () => image(120, 120, (x, y) => {
  if (y > 80 && Math.abs(x - 60) < 50) return 25;                       // shirt
  if (Math.hypot(x - 60, y - 45) < 28) return y < 35 ? 30 : 205;       // hair on top, face below
  if (y > 70 && Math.abs(x - 60) < 9) return 190;                       // neck
  return 150;
});
