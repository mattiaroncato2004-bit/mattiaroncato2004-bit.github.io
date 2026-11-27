// People of the experiment: x drawn from a normal distribution, height f uniform under the bell, so the crowd fills the curve.
import { rng, gauss } from '../lib/geom.js';

export function peoplePlot({ n, mean, sd, seed }) {
  const r = rng(seed), out = [];
  for (let i = 0; i < n; i++) {
    const z = Math.max(-3.2, Math.min(3.2, gauss(r)));
    out.push({ x: mean + z * sd, f: Math.max(1e-6, r()) * Math.exp(-z * z / 2) });
  }
  return out;
}
