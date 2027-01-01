import { afterEach, beforeEach, mock } from 'node:test';
import { Store } from '../src/store.ts';
import type { StoreRecord } from '../src/store.ts';

export const ALBUM = {
  collectionId: 20, collectionName: '\u9752 / \u7A7A...', artistName: '\u30B9\u30D4\u30C3\u30C4',
};
export const SONG = { trackId: 10, collectionId: 20, trackName: '\u7A7A\uFF5E?' };

/** The URLs the test asked for. */
export const urls: string[] = [];

/** Answers lookups in place of the iTunes Store, so that no test uses the network. */
export function useStore(): void {
  beforeEach(() => {
    urls.length = 0;
    offer(ALBUM, SONG);
  });
  afterEach(() => { mock.restoreAll(); });
}

export function offer(...results: StoreRecord[]): void {
  answer(JSON.stringify({ results }));
}

export function answer(body: string): void {
  mock.restoreAll();
  mock.method(Store, 'get', (url: string) => {
    urls.push(url);
    return body;
  });
}
