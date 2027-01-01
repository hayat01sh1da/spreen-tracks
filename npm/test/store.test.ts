import assert from 'node:assert/strict';
import { test } from 'node:test';
import { InvalidLocaleError, StoreError } from '../src/index.ts';
import { Store } from '../src/store.ts';
import { ALBUM, answer, SONG, urls, useStore } from './store-helper.ts';

useStore();

test('songs and albums are found by their IDs', () => {
  assert.deepEqual(new Store('ja_JP').lookup([10, 20, 30]), new Map<number, object>([[20, ALBUM], [10, SONG]]));
  assert.deepEqual(urls, ['https://itunes.apple.com/lookup?id=10,20,30&country=jp&lang=ja_jp']);
});

test('many IDs are looked up in batches', () => {
  new Store('en_US').lookup([...Array.from({ length: 200 }, (_, index) => index + 1), 1]);

  assert.deepEqual(urls.map((url) => url.split('&')[0]?.split(',').length), [150, 50]);
});

test('nothing to look up asks nothing', () => {
  assert.equal(new Store('ja_JP').lookup([]).size, 0);
  assert.deepEqual(urls, []);
});

test('an invalid locale is refused', () => {
  for (const locale of ['ja', 'ja-JP', 'ja_JP&x', 'ja_JP\n', '']) {
    assert.throws(() => new Store(locale), InvalidLocaleError);
  }
});

test('an unreadable answer is an error', () => {
  for (const body of ['<html>', '{}']) {
    answer(body);
    assert.throws(() => new Store('ja_JP').lookup([10]), StoreError);
  }
});
