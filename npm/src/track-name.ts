import { InvalidDelimiterError } from './errors.ts';

export const FULL_WIDTH_TILDES = /[\uFF5E\u301C]/g;
// eslint-disable-next-line no-control-regex
export const FORBIDDEN = /[\\/:*?"<>|\u0000-\u001F]/g;
const TRACK = /^(?:(\d{1,2})-)?(\d{2})[ \t\r\n\f\v]/;

export interface TrackNameOptions {
  delimiter?: string;
  keepCharacters?: boolean;
}

/** The naming conventions: how one file or folder name should be spelt. */
export class TrackName {
  readonly #delimiter: string;
  readonly #keepCharacters: boolean;

  constructor({ delimiter = '_', keepCharacters = false }: TrackNameOptions = {}) {
    if (delimiter.search(FORBIDDEN) >= 0) {
      throw new InvalidDelimiterError(`\`${delimiter}\` cannot be used in filenames. Provide another delimiter.`);
    }
    this.#delimiter = delimiter;
    this.#keepCharacters = keepCharacters;
  }

  /**
   * Returns the path of the file relative to the folder it is in, which gains
   * a `DiscN/` part unless that folder already is the one of the disc.
   */
  file({ filename, parent = '' }: { filename: string; parent?: string }): string {
    const match = TRACK.exec(filename);
    if (!match) return this.folder(filename);

    const [prefix, disc, track = ''] = match as (string | undefined)[];
    const name = this.folder(`${track}${this.#delimiter}${filename.slice(prefix?.length)}`);
    if (disc === undefined) return name;

    const folder = `Disc${Number(disc)}`;
    return parent === folder || parent.startsWith(`${folder}(`) ? name : `${folder}/${name}`;
  }

  folder(name: string): string {
    return this.#keepCharacters ? name : name.replace(FULL_WIDTH_TILDES, '~').replace(FORBIDDEN, '_');
  }
}
