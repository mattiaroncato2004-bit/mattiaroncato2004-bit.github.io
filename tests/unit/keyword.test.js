import { test } from 'node:test';
import assert from 'node:assert/strict';
import { splitKey } from '../../js/ui/keyword.js';
import { STEPS } from '../../js/method/steps.js';

test('splitKey', () => { assert.deepEqual(splitKey('What happened, and why?', 'and why'), ['What happened, ', 'and why', '?']); });
test('six steps, verbatim from the paper (v3), each key inside its question, each with its metric', () => {
  assert.equal(STEPS.length, 6);
  assert.deepEqual(STEPS.map(s => s.name), ['Frame the question', 'Diagnose the barrier', 'Position the offer', 'Map the path', 'Test the change', 'Quantify, then qualify']);
  assert.deepEqual(STEPS.map(s => s.key), ['behavior', 'stops', 'which proof', 'made or lost', 'the result', 'worth it']);
  assert.equal(STEPS[2].question, 'For whom, against what, and with which proof?');
  assert.equal(STEPS[4].question, 'Will the change move behavior, and what will we do with the result?');
  assert.equal(STEPS[5].question, 'What happened, why, and is it worth it?');
  for (const s of STEPS) assert.ok(s.metric && s.metric.split(' ').length <= 6, 'a short metric for every step');
  assert.deepEqual(STEPS.map(s => s.accent), [0, 1, 2, 3, 4, 5]);
  for (const s of STEPS) assert.ok(s.question.includes(s.key));
  assert.equal(STEPS[0].question, 'Which behavior must change, for whom, and why hasn’t it happened?');
});
