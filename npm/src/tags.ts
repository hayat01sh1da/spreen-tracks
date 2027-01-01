import { closeSync, fstatSync, openSync, readSync } from 'node:fs';

type Range = readonly [start: number, end: number];

/**
 * What iTunes wrote into a song it downloaded: the catalogue IDs, which are
 * the same in every country, and the names the song was downloaded under.
 */
export interface Tags {
  trackId: number;
  albumId: number;
  title: string;
  album: string;
  artist: string;
}

/** Returns nothing unless the file is a download, which has both IDs. */
export function readTags(path: string): Tags | undefined {
  const file = openSync(path, 'r');
  try {
    const atoms = new Atoms(file);
    const [trackId, albumId] = [integer(atoms.value('cnID')), integer(atoms.value('plID'))];
    if (!trackId || !albumId) return undefined;

    return {
      trackId,
      albumId,
      title: text(atoms.value('\xA9nam')),
      album: text(atoms.value('\xA9alb')),
      artist: text(atoms.value('aART')) || text(atoms.value('\xA9ART')),
    };
  } finally {
    closeSync(file);
  }
}

/** The tags of an MPEG-4 file, which is made of nested atoms. */
class Atoms {
  /** What is read: the file, then the part of it that has the tags. */
  #source: number | Buffer;
  readonly #list: Range;

  constructor(file: number) {
    this.#source = file;
    // Everything else is in `moov`, and one large read is faster than many.
    const [from, to] = this.#find([0, fstatSync(file).size], 'moov');
    this.#source = this.#read(from, to - from);
    const [start, end] = this.#find(this.#find([0, to - from], 'udta'), 'meta');
    // The atoms in `meta` come after four bytes of its own.
    this.#list = this.#find([start + 4, end], 'ilst');
  }

  /** Returns the value of a tag, which comes after eight bytes describing it. */
  value(type: string): Buffer {
    const [start, end] = this.#find(this.#find(this.#list, type), 'data');
    return this.#read(start + 8, end - start - 8);
  }

  /**
   * Returns where the content of the first atom of the type starts and ends,
   * an empty range if there is none.
   */
  #find([from, end]: Range, type: string): Range {
    let start = from;
    while (start + 8 <= end) {
      const [header, size] = this.#measure(start, end);
      if (size < header || start + size > end) break;
      if (this.#read(start + 4, 4).toString('latin1') === type) return [start + header, start + size];

      start += size;
    }
    return [0, 0];
  }

  /** Returns the length of the header of an atom and of the whole atom. */
  #measure(start: number, end: number): [header: number, size: number] {
    const size = integer(this.#read(start, 4));
    if (size === 0) return [8, end - start];
    if (size === 1) return [16, integer(this.#read(start + 8, 8))];

    return [8, size];
  }

  #read(start: number, length: number): Buffer {
    if (length <= 0) return Buffer.alloc(0);
    if (typeof this.#source !== 'number') return this.#source.subarray(start, start + length);

    const buffer = Buffer.alloc(length);
    return buffer.subarray(0, readSync(this.#source, buffer, 0, length, start));
  }
}

function integer(bytes: Buffer): number {
  return bytes.reduce((sum, byte) => sum * 256 + byte, 0);
}

function text(bytes: Buffer): string {
  const name = bytes.toString();
  return name.includes('\uFFFD') ? '' : name;
}
