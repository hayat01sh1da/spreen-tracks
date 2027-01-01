import { ConflictError, SpreenTracksError } from './errors.ts';
import { Localiser } from './localiser.ts';
import { buildPlan, loadPlan, loadUndo } from './plan.ts';
import type { Rename } from './plan.ts';
import { Renamer } from './renamer.ts';
import { Snapshot } from './snapshot.ts';
import { Store } from './store.ts';
import type { Output } from './streams.ts';
import { TrackName } from './track-name.ts';
import type { TrackNameOptions } from './track-name.ts';

export class InvalidModeError extends SpreenTracksError {}

export const EXTENSIONS: readonly string[] = ['.m4a', '.m4p', '.mp3', '.mp4'];

export interface RunOptions {
  /** `d` for a dry run, `e` to rename. */
  mode?: string;
  /** Receives the progress log. */
  io?: Output;
}

export interface FileOptions extends RunOptions {
  /** The plan or undo log to read. */
  file: string;
}

export interface NamingOptions extends RunOptions, TrackNameOptions {
  extensions?: readonly string[];
  /** Renames downloaded songs to their iTunes names there, such as `ja_JP`. */
  locale?: string;
}

/**
 * Organises the names of the media files below the current directory: plans
 * every rename, rehearses the plan to find clashes, and only then applies it.
 */
export class Application {
  readonly #mode: string;
  readonly #io: Output;
  readonly #snapshot: Snapshot;

  static run(options: NamingOptions = {}): void {
    new Application(options).organise({
      extensions: options.extensions ?? EXTENSIONS, trackName: new TrackName(options), locale: options.locale,
    });
  }

  /** Applies the renames listed in a file as `before<TAB>after` lines. */
  static applyPlan({ file, ...options }: FileOptions): void {
    new Application(options).rename({ renames: loadPlan(file) });
  }

  /** Takes back the renames recorded in an undo log. */
  static undo({ file, ...options }: FileOptions): void {
    new Application(options).rename({ renames: loadUndo(file), undo: true });
  }

  constructor({ mode = 'd', io = process.stdout }: RunOptions = {}) {
    if (mode !== 'd' && mode !== 'e') {
      throw new InvalidModeError(`${mode} is invalid mode. Provide either \`d\`(default) or \`e\`.`);
    }
    this.#mode = mode;
    this.#io = io;
    this.#snapshot = new Snapshot();
  }

  organise({ extensions, trackName, locale }: {
    extensions: readonly string[]; trackName: TrackName; locale?: string | undefined;
  }): void {
    const store = locale === undefined ? undefined : new Store(locale);
    const paths = this.#snapshot.mediaFiles(extensions);
    this.#io.write(`Target extensions are ${extensions.map((extension) => `\`${extension}\``).join(', ')}\n`);
    this.#announce(`Total Target File Count: ${paths.length}`);
    const names = store && this.#localise(paths, store);
    this.rename({ renames: buildPlan({ paths, trackName, names }) });
  }

  rename({ renames, undo = false }: { renames: readonly Rename[]; undo?: boolean }): void {
    if (renames.length === 0) {
      this.#announce('Nothing to Rename');
      return;
    }
    for (const [before, after] of renames) this.#announce(`Renaming: \`${before}\` => \`${after}\``);
    this.#rehearse(renames);
    if (this.#mode === 'e') this.#apply(renames, undo);
    this.#announce(`Done! Total Rename Count: ${renames.length}`);
  }

  #localise(paths: readonly string[], store: Store): Map<string, string> {
    const { total, missing, names } = new Localiser({ paths, store });
    this.#announce(`Found in iTunes Store: ${total - missing.length} of ${total} Downloaded Songs`);
    for (const path of missing) this.#announce(`Not Found in iTunes Store: \`${path}\``);
    return names;
  }

  #rehearse(renames: readonly Rename[]): void {
    const conflicts = renames.flatMap(([before, after]) => {
      const reason = /[\t\r\n]/.test(`${before}${after}`)
        ? 'the name has a tab or a line break'
        : this.#snapshot.rename({ before, after });
      return reason ? [`- \`${before}\` => \`${after}\`: ${reason}`] : [];
    });
    if (conflicts.length === 0) return;

    throw new ConflictError(
      `Nothing was renamed because of ${conflicts.length} conflict(s):\n${conflicts.join('\n')}`,
    );
  }

  #apply(renames: readonly Rename[], undo: boolean): void {
    const renamer = new Renamer();
    this.#announce(`Undo Log: \`${renamer.logPath}\``);
    renamer.apply(renames);
    if (undo) renamer.removeEmptyDiscs(renames);
  }

  #announce(message: string): void {
    this.#io.write(`========== [${this.#mode === 'e' ? 'EXECUTION' : 'DRY RUN'}] ${message} ==========\n`);
  }
}
