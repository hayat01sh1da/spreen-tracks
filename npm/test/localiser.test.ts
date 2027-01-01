import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Localiser } from '../src/localiser.ts';
import { Store } from '../src/store.ts';
import { bytes, library, song, useLibrary, withinLibrary } from './helper.ts';
import { ALBUM, offer, SONG, useStore } from './store-helper.ts';

const ALBUM_NAME = '\u9752 _ \u7A7A.._';
const ARTIST_NAME = '\u30B9\u30D4\u30C3\u30C4';
const LONG = 'A Title That Is Much Longer Than iTunes Allows';

// File => new names of the file, its album folder and its artist folder
const NAMES = {
  'Spitz/Blue_/01 Sky_ Blue.m4p': ['01 \u7A7A\uFF5E_.m4p', ALBUM_NAME, ARTIST_NAME],
  'Spitz/Blue_/Disc1(A)/1-01_Sky_ Blue.m4p': ['1-01_\u7A7A\uFF5E_.m4p', ALBUM_NAME, ARTIST_NAME],
  'Sky_ Blue.m4p': ['\u7A7A\uFF5E_.m4p'],
  // Names that do not match the tags stay
  'Spitz/18_Blue/01 My Sky.m4p': [ARTIST_NAME],
  'Mine/18_Blue/01 My Sky.m4p': [],
};

function localise(...paths: string[]): Localiser {
  return new Localiser({ paths, store: new Store('ja_JP') });
}

useLibrary();
useStore();

test('files, albums and artists take the names of the store', () => {
  for (const [path, names] of Object.entries(NAMES)) {
    withinLibrary([], () => {
      song(path);

      assert.deepEqual([...localise(path).names.values()], names);
    });
  }
});

test('an ID beyond 32 bits is recovered', () => {
  offer(ALBUM, { ...SONG, collectionId: 99 }, { ...SONG, trackId: 10 + 2 ** 32, trackName: 'New' });
  song('01 Sky_ Blue.m4p');

  assert.deepEqual([...localise('01 Sky_ Blue.m4p').names.values()], ['01 New.m4p']);
});

test('a name that iTunes cut is recognised', () => {
  const [cut, short] = [`01 ${LONG.slice(0, 33)}.m4p`, `01 ${LONG.slice(0, 20)}.m4p`];
  for (const path of [cut, short]) song(path, { '\xA9nam': LONG });

  assert.deepEqual([...localise(cut, short).names.keys()], [cut]);
});

test('a name too long for a file is not used', () => {
  offer(ALBUM, { ...SONG, trackName: '\u7A7A'.repeat(90) });
  song('01 Sky_ Blue.m4p');

  assert.equal(localise('01 Sky_ Blue.m4p').names.size, 0);
});

test('a folder whose songs disagree keeps its name', () => {
  offer(
    ALBUM, SONG, { ...ALBUM, collectionId: 21, collectionName: 'Other' }, { ...SONG, trackId: 11, collectionId: 21 },
  );
  const [one, other] = ['Blue_/01 Sky_ Blue.m4p', 'Blue_/02 Sky_ Blue.m4p'] as const;
  song(one);
  song(other, { cnID: bytes(11, 4), plID: bytes(21, 8) });

  assert.deepEqual([...localise(one, other).names.keys()], [one, other]);
});

test('songs the store does not offer are listed', () => {
  offer(ALBUM, { ...SONG, collectionId: 99 });
  library('01 Mine.m4a');
  song('02 Sky_ Blue.m4p');
  const { total, missing, names } = localise('01 Mine.m4a', '02 Sky_ Blue.m4p');

  assert.deepEqual([total, missing, names.size], [1, ['02 Sky_ Blue.m4p'], 0]);
});
