import assert from 'node:assert/strict';
import { existsSync, writeFileSync } from 'node:fs';
import { test } from 'node:test';
import { Application, ConflictError, InvalidDelimiterError, InvalidModeError, InvalidPlanError } from '../src/index.ts';
import { library, logs, song, StringOutput, tree, useLibrary, withinLibrary } from './helper.ts';
import { offer, useStore } from './store-helper.ts';

const NAMES = {
  'A/01 Title.m4a': 'A/01_Title.m4a',
  'A/01 Title.m4p': 'A/01_Title.m4p',
  'A/01 Title.MP3': 'A/01_Title.MP3',
  'A/01 Title.mp4': 'A/01_Title.mp4',
  'A/01 Title.txt': 'A/01 Title.txt',
  'A/.hidden/01 Title.m4a': 'A/.hidden/01 Title.m4a',
  'A/1-01 Title.m4a': 'A/Disc1/01_Title.m4a',
  'A/12-01 Title.m4a': 'A/Disc12/01_Title.m4a',
  'A/Disc1/1-01 Title.m4a': 'A/Disc1/01_Title.m4a',
  'A/Disc1(BEST)/1-01 Title.m4a': 'A/Disc1(BEST)/01_Title.m4a',
  'A/Disc1/2-01 Title.m4a': 'A/Disc1/Disc2/01_Title.m4a',
  // Only the track number is followed by the delimiter
  'A/02 Summer of 69 Live.m4a': 'A/02_Summer of 69 Live.m4a',
  'A/Summer of 69 Live.m4a': 'A/Summer of 69 Live.m4a',
  'A\uFF5EB/C\u301C/01 D\u301C.m4a': 'A~B/C~/01_D~.m4a',
  'A: B/01 What?.m4a': 'A_ B/01_What_.m4a',
};

const CONFLICTS = [
  ['A/01 Title.m4a', 'A/01_Title.m4a', 'A/02 Other.m4a'],
  ['A/01 Title.m4a', 'A/01_TITLE.m4a'],
  ['A/01 T~.m4a', 'A/01 T\u301C.m4a'],
  ['A~/01_Title.m4a', 'A\u301C/02_Title.m4a'],
  ['A/Disc1', 'A/1-01 Title.m4a'],
];

const IMPOSSIBLE_PLANS = ['A/none.m4a\tA/y.m4a', 'A\tA/B', 'A/x.m4a\tA/y.m4a/x.m4a'];

const io = new StringOutput();

useLibrary();
useStore();

test('an unknown mode is refused', () => {
  assert.throws(() => { Application.run({ mode: 'a', io }); }, (error) => {
    assert.ok(error instanceof InvalidModeError);
    assert.equal(error.message, 'a is invalid mode. Provide either `d`(default) or `e`.');
    return true;
  });
});

test('an unusable delimiter is refused', () => {
  assert.throws(() => { Application.run({ delimiter: '/', io }); }, InvalidDelimiterError);
});

test('a dry run touches nothing', () => {
  library('Artist/Album/1-01 Title.m4a');
  Application.run({ io });

  assert.deepEqual(Object.keys(tree()), ['Artist/Album/1-01 Title.m4a']);
  assert.deepEqual(logs(), []);
});

test('names take one shape', () => {
  for (const [before, after] of Object.entries(NAMES)) {
    withinLibrary([before], () => {
      Application.run({ mode: 'e', io });

      assert.deepEqual(tree(), { [after]: before });
    });
  }
});

test('the options change the shape', () => {
  library('A\u301C/01 What?.mp3', 'A\u301C/01 Title.m4a');
  Application.run({ extensions: ['.mp3'], delimiter: '-', mode: 'e', keepCharacters: true, io });

  assert.deepEqual(Object.keys(tree()), ['A\u301C/01 Title.m4a', 'A\u301C/01-What?.mp3']);
});

test('folders keep their other files', () => {
  library('A\u301C/01 Title.m4a', 'A\u301C/cover.jpg');
  Application.run({ mode: 'e', io });

  assert.deepEqual(Object.keys(tree()), ['A~/01_Title.m4a', 'A~/cover.jpg']);
});

test('conflicts rename nothing', () => {
  for (const paths of CONFLICTS) {
    withinLibrary(paths, () => {
      assert.throws(() => { Application.run({ mode: 'e', io }); }, ConflictError);

      assert.deepEqual(tree(), Object.fromEntries(paths.map((path) => [path, path])));
      assert.deepEqual(logs(), []);
    });
  }
});

test('undo', () => {
  library('A\u301C/B\u301C/1-01 T.m4a', 'A\u301C/02 T.m4a');
  const before = tree();
  Application.run({ mode: 'e', io });
  const after = tree();
  const [log = ''] = logs();
  Application.undo({ file: log, io });

  assert.deepEqual(tree(), after);

  Application.undo({ file: log, mode: 'e', io });

  assert.deepEqual(tree(), before);
  assert.ok(!existsSync('A\u301C/B\u301C/Disc1'));
});

test('redo', () => {
  library('A\u301C/B\u301C/1-01 T.m4a');
  Application.run({ mode: 'e', io });
  const after = tree();
  const [log = ''] = logs();
  Application.undo({ file: log, mode: 'e', io });
  Application.undo({ file: logs().find((path) => path !== log) ?? '', mode: 'e', io });

  assert.deepEqual(tree(), after);
});

test('a plan', () => {
  library('A/x.m4a', 'A/y.m4a');
  // The second line takes the name the first one frees; the last one changes only the case
  writeFileSync('plan.tsv', '\uFEFFA/x.m4a\tNew/z.m4a\r\n./A/y.m4a\tA/x.m4a\r\nA\ta\r\n');
  Application.applyPlan({ file: 'plan.tsv', mode: 'e', io });

  assert.deepEqual(tree(), { 'New/z.m4a': 'A/x.m4a', 'a/x.m4a': 'A/y.m4a' });
});

test('an invalid plan', () => {
  library('A/x.m4a');
  writeFileSync('plan.tsv', 'A/x.m4a\t../x.m4a');

  assert.throws(() => { Application.applyPlan({ file: 'plan.tsv', mode: 'e', io }); }, InvalidPlanError);
  assert.deepEqual(Object.keys(tree()), ['A/x.m4a']);
});

test('an impossible plan', () => {
  library('A/x.m4a', 'A/y.m4a');
  for (const line of IMPOSSIBLE_PLANS) {
    writeFileSync('plan.tsv', line);
    assert.throws(() => { Application.applyPlan({ file: 'plan.tsv', mode: 'e', io }); }, ConflictError, line);
  }

  assert.deepEqual(Object.keys(tree()), ['A/x.m4a', 'A/y.m4a']);
});

test('a locale renames downloads, which can be undone', () => {
  song('Spitz/Blue_/1-01 Sky_ Blue.m4p');
  Application.run({ locale: 'ja_JP', mode: 'e', io });

  assert.deepEqual(Object.keys(tree()), ['\u30B9\u30D4\u30C3\u30C4/\u9752 _ \u7A7A.._/Disc1/01_\u7A7A~_.m4p']);

  Application.undo({ file: logs()[0] ?? '', mode: 'e', io });

  assert.deepEqual(Object.keys(tree()), ['Spitz/Blue_/1-01 Sky_ Blue.m4p']);
});

test('a song the store does not offer keeps its name', () => {
  offer();
  song('A/01 Sky_ Blue.m4p');
  library('A/02 Mine.m4a');
  const output = new StringOutput();
  Application.run({ locale: 'en_US', mode: 'e', io: output });

  assert.deepEqual(Object.keys(tree()), ['A/01_Sky_ Blue.m4p', 'A/02_Mine.m4a']);
  assert.match(output.text, /Found in iTunes Store: 0 of 1 Downloaded Songs/);
  assert.match(output.text, /Not Found in iTunes Store: `A\/01 Sky_ Blue\.m4p`/);
});
