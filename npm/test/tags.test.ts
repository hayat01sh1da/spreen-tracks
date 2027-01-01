import assert from 'node:assert/strict';
import { writeFileSync } from 'node:fs';
import { test } from 'node:test';
import { readTags } from '../src/tags.ts';
import { library, song, useLibrary } from './helper.ts';

useLibrary();

test('a download has IDs and names', () => {
  song('a.m4p');

  assert.deepEqual(readTags('a.m4p'), {
    trackId: 10, albumId: 20, title: 'Sky: Blue', album: 'Blue.', artist: 'Spitz',
  });
});

test('the artist of the song stands in for the one of the album', () => {
  song('a.m4p', { aART: '' });

  assert.equal(readTags('a.m4p')?.artist, 'Spitz feat. X');
});

test('a name that is not UTF-8 is left out', () => {
  song('a.m4p', { '\xA9nam': Buffer.from([0xFF]) });

  assert.equal(readTags('a.m4p')?.title, '');
});

test('other files are not downloads', () => {
  library('text.m4a');
  writeFileSync('empty.m4a', '');
  song('no-song.m4a', { cnID: '' });
  song('no-album.m4a', { plID: '' });

  for (const path of ['text.m4a', 'empty.m4a', 'no-song.m4a', 'no-album.m4a']) {
    assert.equal(readTags(path), undefined, path);
  }
});
