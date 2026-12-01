// Leaf outlines as plain points: pure, no DOM. A leaf lies along x, the stalk at -len/2.

// The ginkgo (the leaf Mattia chose from ten, 1 Dec 2026): a fan opening from the stalk, its outer edge gently
// waved and cleft in the middle. Points start at the stalk and run round the fan; close the path to fill it.
export function ginkgo(len) {
  const L = len / 2, R = len * 0.85, half = 52 * Math.PI / 180, notch = 7 * Math.PI / 180, n = 140;
  const outline = [[-L, 0]];
  for (let i = 0; i <= n; i++) {
    const a = -half + i / n * 2 * half;
    const r = Math.abs(a) < notch ? R * (0.72 + 0.28 * Math.abs(a) / notch) : R * (1 + 0.025 * Math.sin(Math.abs(a) * 26));   // the same waves on both halves
    outline.push([-L + r * Math.cos(a), r * Math.sin(a)]);
  }
  return { outline, attach: [-L, 0] };
}
