import { spawnSync } from 'node:child_process';
import { InvalidLocaleError, StoreError } from './errors.ts';

const URL = 'https://itunes.apple.com/lookup';
const LOCALE = /^[a-z]{2}_([a-z]{2})$/i;
const BATCH = 150;
const TIMEOUT = 60_000;
const MAXIMUM_ANSWER = 64 * 1024 * 1024;

/** Node.js has no blocking request, so another process makes it. */
const REQUEST = `
  try {
    const response = await fetch(process.argv[1], { signal: AbortSignal.timeout(${TIMEOUT}) });
    if (!response.ok) throw new Error(\`HTTP \${response.status}\`);
    process.stdout.write(await response.text());
  } catch (error) {
    process.stderr.write(String(error.cause?.message || error.message));
    process.exitCode = 1;
  }
`;

/** What the store knows about a song or an album. An album has no track. */
export interface StoreRecord {
  trackId?: number;
  trackName?: string;
  collectionId?: number;
  collectionName?: string;
  artistName?: string;
}

/**
 * The iTunes Store of one country, which knows songs and albums by their
 * catalogue IDs. Nothing but the IDs and the locale is sent to it.
 */
export class Store {
  readonly #query: string;

  static get(url: string): string {
    const { error, status, stdout, stderr } = spawnSync(
      process.execPath, ['--input-type=module', '--eval', REQUEST, url],
      { encoding: 'utf8', maxBuffer: MAXIMUM_ANSWER },
    );
    if (error || status !== 0) throw new StoreError(`iTunes Store lookup failed: ${error?.message ?? stderr}`);

    return stdout;
  }

  constructor(locale: string) {
    const country = LOCALE.exec(locale)?.[1];
    if (country === undefined) {
      throw new InvalidLocaleError(
        `\`${locale}\` is invalid locale. Provide a language and a country, such as \`ja_JP\`.`,
      );
    }
    this.#query = `country=${country.toLowerCase()}&lang=${locale.toLowerCase()}`;
  }

  /** Returns the songs and albums the store offers, by their IDs. */
  lookup(ids: Iterable<number>): Map<number, StoreRecord> {
    const unique = [...new Set(ids)];
    const records = new Map<number, StoreRecord>();
    for (let start = 0; start < unique.length; start += BATCH) {
      for (const record of this.#fetch(unique.slice(start, start + BATCH))) {
        records.set(record.trackId ?? record.collectionId ?? 0, record);
      }
    }
    return records;
  }

  #fetch(ids: readonly number[]): StoreRecord[] {
    const body = Store.get(`${URL}?id=${ids.join(',')}&${this.#query}`);
    const records = parse(body);
    if (!records) throw new StoreError('iTunes Store lookup failed: the answer is not readable');

    return records;
  }
}

function parse(body: string): StoreRecord[] | undefined {
  try {
    return (JSON.parse(body) as { results?: StoreRecord[] }).results;
  } catch {
    return undefined;
  }
}
