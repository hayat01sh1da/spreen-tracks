import { isUtf8 } from 'node:buffer';
import { readdirSync, statSync } from 'node:fs';
import { ancestors, byBytes } from './paths.ts';

/**
 * The paths below the current directory, held in memory so that a whole plan
 * can be rehearsed, each rename seeing the outcome of the ones before it.
 */
export class Snapshot {
  /** Whether each path is a folder. */
  readonly #folders = new Map<string, boolean>();
  /** How many paths share a name on a file system that ignores case. */
  readonly #folded = new Map<string, number>();

  constructor() {
    this.#read(Buffer.from('.'), '');
  }

  /** Visible files with one of the extensions, sorted. */
  mediaFiles(extensions: readonly string[]): string[] {
    const suffixes = extensions.map((extension) => extension.toLowerCase());
    return [...this.#folders]
      .filter(([path, folder]) => !folder && path.isWellFormed() && !/(?:^|\/)\./.test(path))
      .map(([path]) => path)
      .filter((path) => suffixes.some((suffix) => path.toLowerCase().endsWith(suffix)))
      .sort(byBytes);
  }

  /** Rehearses one rename. Returns the reason why it is impossible, if any. */
  rename({ before, after }: { before: string; after: string }): string | undefined {
    const obstacle = this.#obstacle(before, after);
    if (obstacle) return obstacle;

    const moved = this.#remove(before);
    const free = !this.#folded.get(fold(after));
    for (const [path, folder] of moved) this.#add(`${free ? after : before}${path.slice(before.length)}`, folder);
    if (!free) return 'the target already exists';

    for (const path of ancestors(after)) if (!this.#folders.has(path)) this.#add(path, true);
    return undefined;
  }

  /** Links are listed but not followed. */
  #read(directory: Buffer, prefix: string): void {
    for (const entry of readdirSync(directory, { encoding: 'buffer', withFileTypes: true })) {
      const location = Buffer.concat([directory, Buffer.from('/'), entry.name]);
      const path = `${prefix}${decode(entry.name)}`;
      this.#add(path, entry.isDirectory() || (entry.isSymbolicLink() && isFolder(location)));
      if (entry.isDirectory()) this.#read(location, `${path}/`);
    }
  }

  #obstacle(before: string, after: string): string | undefined {
    if (!this.#folders.has(before)) return 'the source does not exist';
    if (after.startsWith(`${before}/`)) return 'the target is inside the source';
    if (ancestors(after).some((path) => this.#folders.get(path) === false)) return 'a parent of the target is a file';
    return undefined;
  }

  #add(path: string, folder: boolean): void {
    this.#folders.set(path, folder);
    this.#folded.set(fold(path), (this.#folded.get(fold(path)) ?? 0) + 1);
  }

  #remove(path: string): [string, boolean][] {
    const moved = this.#folders.get(path)
      ? [...this.#folders].filter(([other]) => other === path || other.startsWith(`${path}/`))
      : [[path, false] as [string, boolean]];
    for (const [other] of moved) {
      this.#folders.delete(other);
      this.#folded.set(fold(other), (this.#folded.get(fold(other)) ?? 0) - 1);
    }
    return moved;
  }
}

/**
 * A name that is not UTF-8 keeps its bytes as lone surrogates, which no real
 * name has, so that it stays distinct and is recognised by `isWellFormed`.
 */
function decode(name: Buffer): string {
  if (isUtf8(name)) return name.toString();

  return Array.from(name, (byte) => String.fromCharCode(byte < 0x80 ? byte : 0xDC00 + byte)).join('');
}

function isFolder(location: Buffer): boolean {
  return statSync(location, { throwIfNoEntry: false })?.isDirectory() ?? false;
}

/**
 * Windows and macOS treat names that differ only in case or in Unicode
 * normalisation as the same name, so they clash everywhere.
 */
function fold(path: string): string {
  return path.isWellFormed() ? path.normalize('NFC').toLowerCase() : path;
}
