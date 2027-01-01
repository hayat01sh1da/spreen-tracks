import assert from 'node:assert/strict';
import { test } from 'node:test';
import { InvalidDelimiterError } from '../src/errors.ts';
import { TrackName } from '../src/track-name.ts';

test('the delimiter follows the track number', () => {
  assert.equal(new TrackName({ delimiter: '-' }).file({ filename: '02 Summer of 69.m4a' }), '02-Summer of 69.m4a');
});

test('the disc number becomes a folder', () => {
  const name = new TrackName();

  assert.equal(name.file({ filename: '1-01 Title.m4a', parent: 'A' }), 'Disc1/01_Title.m4a');
  assert.equal(name.file({ filename: '1-01 Title.m4a', parent: 'Disc1(BEST)' }), '01_Title.m4a');
  assert.equal(name.file({ filename: '1-01 Title.m4a', parent: 'Disc12' }), 'Disc1/01_Title.m4a');
});

test('characters are replaced unless they are kept', () => {
  assert.equal(new TrackName().folder('A: B\uFF5E'), 'A_ B~');
  assert.equal(new TrackName({ keepCharacters: true }).folder('A: B\uFF5E'), 'A: B\uFF5E');
});

test('a delimiter that filenames cannot have is refused', () => {
  for (const delimiter of ['/', '\\', ':', '\t']) {
    assert.throws(() => new TrackName({ delimiter }), InvalidDelimiterError);
  }
});
