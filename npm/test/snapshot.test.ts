import assert from 'node:assert/strict';
import { symlinkSync, writeFileSync } from 'node:fs';
import { test } from 'node:test';
import { Snapshot } from '../src/snapshot.ts';
import { library, useLibrary } from './helper.ts';

useLibrary();

test('visible files with one of the extensions are found', () => {
  library('b/2.MP3', 'a/1.mp3', 'a/.hidden/3.mp3', 'a/4.txt', '.5.mp3');

  assert.deepEqual(new Snapshot().mediaFiles(['.mp3']), ['a/1.mp3', 'b/2.MP3']);
});

test('each rename sees the ones before it', () => {
  library('a/x', 'a/y');
  const snapshot = new Snapshot();

  assert.equal(snapshot.rename({ before: 'a/y', after: 'a/x' }), 'the target already exists');
  assert.equal(snapshot.rename({ before: 'a/x', after: 'b/x' }), undefined);
  assert.equal(snapshot.rename({ before: 'a/y', after: 'a/x' }), undefined);
  assert.equal(snapshot.rename({ before: 'a', after: 'b/a' }), undefined);
  assert.equal(snapshot.rename({ before: 'b/a/x', after: 'x' }), undefined);
});

test('names that differ in case or normalisation only are the same', () => {
  library('caf\u00E9', 'x', 'y');
  const snapshot = new Snapshot();

  assert.equal(snapshot.rename({ before: 'x', after: 'CAFE\u0301' }), 'the target already exists');
  assert.equal(snapshot.rename({ before: 'y', after: 'Y' }), undefined);
});

test('impossible renames are explained', () => {
  library('a/x');
  const snapshot = new Snapshot();

  assert.equal(snapshot.rename({ before: 'b', after: 'c' }), 'the source does not exist');
  assert.equal(snapshot.rename({ before: 'a', after: 'a/b' }), 'the target is inside the source');
  assert.equal(snapshot.rename({ before: 'a/x', after: 'a/x/y' }), 'the target is inside the source');
  library('z');
  assert.equal(new Snapshot().rename({ before: 'z', after: 'a/x/z' }), 'a parent of the target is a file');
});

test('links to folders are not followed', { skip: process.platform === 'win32' }, () => {
  library('a/1.mp3');
  symlinkSync('a', 'link');

  assert.deepEqual(new Snapshot().mediaFiles(['.mp3']), ['a/1.mp3']);
});

test('names that are not UTF-8 are left alone', { skip: process.platform !== 'linux' }, () => {
  library('a/1.mp3');
  writeFileSync(Buffer.from('a/\xFF.mp3', 'latin1'), '');
  const snapshot = new Snapshot();

  assert.deepEqual(snapshot.mediaFiles(['.mp3']), ['a/1.mp3']);
  assert.equal(snapshot.rename({ before: 'a', after: 'b' }), undefined);
});
