import type { Store, StoreRecord } from './store.ts';
import { readTags } from './tags.ts';
import type { Tags } from './tags.ts';
import { FORBIDDEN, FULL_WIDTH_TILDES } from './track-name.ts';

const TRACK = /^(?:\d{1,2}-)?\d{2}./u;
const DISC = /^Disc\d+(?:\(|$)/;
/** iTunes cuts names at 40 characters, track number and extension included. */
const SHORTEST_CUT = 28;
/** Most file systems refuse longer names. */
const MAXIMUM_BYTES = 255;
/** The tag only holds the lower 32 bits of the ID of a song. */
const OVERFLOW = 2 ** 32;

/**
 * Finds the names that downloaded songs, their albums and their artists have
 * in the iTunes Store of another country. Only a name that still is the one
 * iTunes gave is replaced, so names chosen by hand stay.
 */
export class Localiser {
  readonly total: number;
  readonly missing: string[];
  readonly #records: Map<number, StoreRecord>;
  readonly #proposed = new Map<string, Set<string>>();

  constructor({ paths, store }: { paths: readonly string[]; store: Store }) {
    const downloads = paths.flatMap((path): [string, Tags][] => {
      const tags = readTags(path);
      return tags ? [[path, tags]] : [];
    });
    this.#records = store.lookup(downloads.flatMap(([, tags]) => [...trackIds(tags), tags.albumId]));
    this.total = downloads.length;
    this.missing = downloads.filter(([, tags]) => !this.#song(tags)).map(([path]) => path);
    for (const [path, tags] of downloads) this.#localise(path, tags);
  }

  /** The new names by path, without folders whose songs disagree. */
  get names(): Map<string, string> {
    return new Map([...this.#proposed].flatMap(([path, names]): [string, string][] => {
      const [name = '', ...others] = names;
      return others.length === 0 ? [[path, name]] : [];
    }));
  }

  /**
   * Returns what the store knows about the song, which must be on the same
   * album for the ID to be the right one.
   */
  #song(tags: Tags): StoreRecord | undefined {
    return trackIds(tags).map((id) => this.#records.get(id)).find((record) => record?.collectionId === tags.albumId);
  }

  #localise(path: string, tags: Tags): void {
    const song = this.#song(tags);
    if (!song) return;

    this.#localiseFile(path, tags.title, song.trackName);
    const album = this.#records.get(tags.albumId);
    if (album) this.#localiseFolders(path, tags, album);
  }

  #localiseFile(path: string, old: string, name = ''): void {
    const file = path.slice(path.lastIndexOf('/') + 1);
    const dot = file.lastIndexOf('.');
    const stem = file.slice(0, Math.max(dot, 0));
    const number = ['', TRACK.exec(stem)?.[0] ?? ''].find((prefix) => isSame(stem.slice(prefix.length), old));
    if (number !== undefined) this.#propose(path, `${number}${name}${file.slice(dot)}`);
  }

  /** iTunes keeps songs in `Artist/Album/`, here with or without `DiscN/`. */
  #localiseFolders(path: string, tags: Tags, album: StoreRecord): void {
    const folders = path.split('/').slice(0, -1);
    if (DISC.test(folders.at(-1) ?? '')) folders.pop();
    this.#localiseFolder(folders, tags.album, album.collectionName);
    this.#localiseFolder(folders.slice(0, -1), tags.artist, album.artistName);
  }

  #localiseFolder(folders: readonly string[], old: string, name = ''): void {
    if (isSame(folders.at(-1) ?? '', old)) this.#propose(folders.join('/'), name.replace(/\.$/, '_'));
  }

  #propose(path: string, name: string): void {
    const allowed = name.replace(FORBIDDEN, '_').replace(/^\./, '_');
    if (Buffer.byteLength(allowed) > MAXIMUM_BYTES) return;

    this.#proposed.set(path, (this.#proposed.get(path) ?? new Set()).add(allowed));
  }
}

function trackIds(tags: Tags): number[] {
  return [tags.trackId, tags.trackId + OVERFLOW];
}

/** Whether the name is the one iTunes made of a tag. */
function isSame(name: string, tag: string): boolean {
  const [one, other] = [simplify(name), simplify(tag)];
  return one !== '' && (one === other || (Array.from(one).length >= SHORTEST_CUT && other.startsWith(one)));
}

function simplify(name: string): string {
  return name.normalize('NFC').replace(FULL_WIDTH_TILDES, '~').replace(FORBIDDEN, '_').replace(/^\.|\.$/g, '_');
}
