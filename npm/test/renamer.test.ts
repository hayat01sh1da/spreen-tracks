import assert from 'node:assert/strict';
import { existsSync, mkdirSync, readFileSync } from 'node:fs';
import { test } from 'node:test';
import { Renamer } from '../src/renamer.ts';
import { library, tree, useLibrary } from './helper.ts';

useLibrary();

test('every rename is logged', () => {
  library('a/x');
  const renamer = new Renamer();
  renamer.apply([['a/x', 'b/c/x'], ['b/c', 'b/d']]);

  assert.deepEqual(tree(), { 'b/d/x': 'a/x' });
  assert.match(renamer.logPath, /^track-delimiter-undo-\d{8}-\d{6}-\d{6}\.tsv$/);
  assert.equal(readFileSync(renamer.logPath, 'utf8'), 'b/c/x\ta/x\nb/d\tb/c\n');
});

test('only empty disc folders are removed', () => {
  mkdirSync('a/Disc1', { recursive: true });
  mkdirSync('b');
  library('c/Disc2/x');
  new Renamer().removeEmptyDiscs([['a/Disc1/x', 'x'], ['b/x', 'x'], ['c/Disc2/y', 'y'], ['d/Disc3/x', 'x']]);

  assert.deepEqual([existsSync('a/Disc1'), existsSync('b'), existsSync('c/Disc2')], [false, true, true]);
});
