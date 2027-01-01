import assert from 'node:assert/strict';
import { writeFileSync } from 'node:fs';
import { test } from 'node:test';
import { CLI, VERSION } from '../src/index.ts';
import { library, logs, song, StringOutput, tree, useLibrary } from './helper.ts';
import { useStore } from './store-helper.ts';

const DRY_RUN = `Target extensions are \`.m4a\`, \`.m4p\`, \`.mp3\`, \`.mp4\`
========== [DRY RUN] Total Target File Count: 1 ==========
========== [DRY RUN] Renaming: \`A/01 Title.m4a\` => \`A/01_Title.m4a\` ==========
========== [DRY RUN] Done! Total Rename Count: 1 ==========
`;

function start(...argv: string[]): { status: number; out: string; err: string } {
  const [stdout, stderr] = [new StringOutput(), new StringOutput()];
  return { status: CLI.start({ argv, streams: { stdout, stderr } }), out: stdout.text, err: stderr.text };
}

useLibrary();
useStore();

test('a dry run is the default', () => {
  library('A/01 Title.m4a');

  assert.deepEqual(start(), { status: 0, out: DRY_RUN, err: '' });
  assert.deepEqual(Object.keys(tree()), ['A/01 Title.m4a']);
});

test('the naming options', () => {
  library('A/01 T?.m4a', 'A/02 T.mp3', 'A/03 T.mp4');

  assert.equal(start('--extension', '.m4a,.mp3', '--delimiter', '-', '--keep-characters', '--mode', 'e').status, 0);
  assert.deepEqual(Object.keys(tree()), ['A/01-T?.m4a', 'A/02-T.mp3', 'A/03 T.mp4']);
});

test('a locale', () => {
  song('01 Sky_ Blue.m4p');
  const { status, out } = start('--locale', 'ja_JP');

  assert.equal(status, 0);
  assert.match(out, /Renaming: `01 Sky_ Blue\.m4p` => `01_\u7A7A~_\.m4p`/);
});

test('nothing to rename', () => {
  library('A/01_Title.m4a');
  const { status, out } = start('--mode', 'e');

  assert.equal(status, 0);
  assert.match(out, /\[EXECUTION\] Nothing to Rename/);
});

test('a conflict', () => {
  library('A/01 Title.m4a', 'A/01_Title.m4a');
  const { status, err } = start();

  assert.equal(status, 1);
  assert.match(err, /the target already exists/);
});

test('a plan and its undo', () => {
  library('A/x.m4a');
  writeFileSync('plan.tsv', 'A/x.m4a\tB/y.m4a\n');

  assert.equal(start('--plan', 'plan.tsv', '--mode', 'e').status, 0);
  assert.deepEqual(Object.keys(tree()), ['B/y.m4a']);

  assert.equal(start('--undo', logs()[0] ?? '', '--mode', 'e').status, 0);
  assert.deepEqual(Object.keys(tree()), ['A/x.m4a']);
});

test('a missing plan', () => {
  const { status, err } = start('--plan', 'none.tsv');

  assert.equal(status, 1);
  assert.match(err, /none\.tsv/);
});

test('invalid arguments', () => {
  for (const argv of [['--mode', 'a'], ['--plan', 'a', '--undo', 'b']]) {
    const { status, err } = start(...argv);

    assert.equal(status, 1);
    assert.match(err, /invalid/);
  }
});

test('the version', () => {
  assert.deepEqual(start('--version'), { status: 0, out: `${VERSION}\n`, err: '' });
});

test('the help', () => {
  const { status, out } = start('--help');

  assert.equal(status, 0);
  assert.match(out, /Usage: spreen-tracks \[options\]/);
  for (const text of ['Naming:', '--locale LOCALE', 'Instead of naming:', 'General:', 'Examples:']) {
    assert.ok(out.includes(text), text);
  }
});
