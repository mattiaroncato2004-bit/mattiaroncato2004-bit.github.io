import { test } from 'node:test';
import assert from 'node:assert/strict';
import { extractBeads, tear } from '../../js/hero/portrait.js';
import { disc, photoLike } from './_img.js';

for (const B of [150, 230, 40]) test(`removes a flat background of value ${B}`, () => {
  const beads = extractBeads(disc(B), { grid: 60 });
  assert.ok(beads.length > 300, `only ${beads.length} beads`);
  for (const b of beads) assert.ok(Math.hypot(b.hx - 30, b.hy - 30) <= 16.5, `bead at ${b.hx},${b.hy}`);
});

test('face beads are metal, garment beads mix three materials', () => {
  const beads = extractBeads(photoLike(), { grid: 60 });
  const face = beads.filter(b => b.region === 'face'), garment = beads.filter(b => b.region === 'garment');
  assert.ok(face.length > 50 && garment.length > 200);
  assert.ok(face.every(b => b.material === 'metal'));
  assert.deepEqual(new Set(garment.map(b => b.material)), new Set(['metal', 'ceramic', 'glass']));
});

test('extraction is deterministic', () => {
  assert.deepEqual(extractBeads(photoLike(), { grid: 60 }), extractBeads(photoLike(), { grid: 60 }));
});

test('tear removes beads below a ragged edge and returns one start point per column', () => {
  const beads = extractBeads(photoLike(), { grid: 60 });
  const { kept, edge } = tear(beads, { seed: 3, maxRows: 6 });
  assert.ok(kept.length < beads.length);
  const cols = new Set(beads.filter(b => b.region === 'garment').map(b => b.hx));
  assert.ok(edge.length > 0 && edge.length <= cols.size);
  for (const p of edge) assert.ok(!kept.some(b => b.hx === p.x && b.hy > p.y), 'nothing kept below the edge');
});

test('removes a wall lit from one side (smooth gradient 150 to 215)', async () => {
  const { image } = await import('./_img.js');
  const img = image(120, 120, (x, y) => Math.hypot(x - 60, y - 60) <= 30 ? 30 : 215 - x * 65 / 119);
  const beads = extractBeads(img, { grid: 60 });
  for (const b of beads) assert.ok(Math.hypot(b.hx - 30, b.hy - 30) <= 16.5, `bead at ${b.hx},${b.hy}`);
});
