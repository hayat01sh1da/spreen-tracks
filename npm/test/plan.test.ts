import assert from 'node:assert/strict';
import { writeFileSync } from 'node:fs';
import { test } from 'node:test';
import { InvalidPlanError } from '../src/errors.ts';
import { buildPlan, loadPlan, loadUndo } from '../src/plan.ts';
import { TrackName } from '../src/track-name.ts';
import { useLibrary } from './helper.ts';

const INVALID_PLANS = [
  'A/x.m4a', 'A/x.m4a\t', 'A/x.m4a\tB\tC', 'A/x.m4a\t../x.m4a', 'A/x.m4a\t/x.m4a', 'A/x.m4a\tC:/x.m4a',
];

useLibrary();

test('files come first, then the deepest folders', () => {
  assert.deepEqual(buildPlan({ paths: ['A?/B?/01 T.m4a', 'A?/x.m4a'], trackName: new TrackName() }), [
    ['A?/B?/01 T.m4a', 'A?/B?/01_T.m4a'], ['A?/B?', 'A?/B_'], ['A?', 'A_'],
  ]);
});

test('a byte order mark, Windows line endings and leading dots are accepted', () => {
  writeFileSync('plan.tsv', '\uFEFFA/x\tB/z\r\n\r\n./A/y\tA/x\n');

  assert.deepEqual(loadPlan('plan.tsv'), [['A/x', 'B/z'], ['A/y', 'A/x']]);
  assert.deepEqual(loadUndo('plan.tsv'), [['A/y', 'A/x'], ['A/x', 'B/z']]);
});

test('malformed lines are refused with their number', () => {
  for (const line of INVALID_PLANS) {
    writeFileSync('plan.tsv', `a\tb\n${line}`);
    assert.throws(() => loadPlan('plan.tsv'), InvalidPlanError, line);
  }
  assert.throws(() => loadPlan('plan.tsv'), /^Error: plan\.tsv:2: expected two tab-separated paths/);
});

test('lines that are not UTF-8 are refused', () => {
  writeFileSync('plan.tsv', Buffer.from('a\xFF\tb\n', 'latin1'));

  assert.throws(() => loadPlan('plan.tsv'), InvalidPlanError);
});
