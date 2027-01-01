import { Application, EXTENSIONS } from './application.ts';
import type { NamingOptions } from './application.ts';
import { SpreenTracksError } from './errors.ts';
import { OptionParser, ParseError } from './option-parser.ts';
import type { Streams } from './streams.ts';
import { isSystemError } from './system-error.ts';
import { VERSION } from './version.ts';

const MODES = ['d', 'e'] as const;

const BANNER = `Usage: spreen-tracks [options]

Tidies the names of the music and video files below the current folder,
such as \`1-01 Title.m4a\` => \`Disc1/01_Title.m4a\`.
Nothing is renamed until you add \`--mode e\`.`;

const EXAMPLES = `
Examples:
    spreen-tracks                            Show what would be renamed
    spreen-tracks --mode e                   Rename
    spreen-tracks --locale ja_JP             Show it with the names in Japan
    spreen-tracks --undo LOG.tsv --mode e    Take back an earlier run`;

export interface CLIOptions {
  /** The arguments after the name of the command. */
  argv?: readonly string[];
  streams?: Streams;
}

/**
 * Command line interface behind the `spreen-tracks` executable:
 * `spreen-tracks [--extension EXT,...] [--delimiter CHAR] [--keep-characters]
 * [--locale LOCALE] [--mode d|e]`, or `--plan FILE` / `--undo FILE` in place of the naming options.
 */
export class CLI {
  readonly #argv: readonly string[];
  readonly #streams: Streams;
  readonly #parser: OptionParser;
  readonly #naming: NamingOptions = {};
  #mode = 'd';
  #file = '';
  #action = (): void => { Application.run({ ...this.#naming, ...this.#options }); };

  /** Returns the exit status. */
  static start(options: CLIOptions = {}): number {
    return new CLI(options).run();
  }

  constructor({ argv = process.argv.slice(2), streams = process }: CLIOptions = {}) {
    this.#argv = argv;
    this.#streams = streams;
    this.#parser = this.#createParser();
  }

  run(): number {
    try {
      this.#parser.parse(this.#argv);
      this.#action();
      return 0;
    } catch (error) {
      if (error instanceof SpreenTracksError || error instanceof ParseError || isSystemError(error)) {
        this.#streams.stderr.write(`${error.message}\n`);
        return 1;
      }
      throw error;
    }
  }

  get #options(): { mode: string; io: Streams['stdout'] } {
    return { mode: this.#mode, io: this.#streams.stdout };
  }

  #print(text: string): void {
    this.#streams.stdout.write(text);
  }

  #createParser(): OptionParser {
    const parser = new OptionParser(BANNER);
    this.#namingOptions(parser);
    this.#fileOptions(parser);
    return parser
      .separator('\nGeneral:')
      .on({
        flag: '--mode MODE',
        description: 'd shows the plan (dry run, default), e renames',
        values: MODES,
        handler: (value) => { this.#mode = value; },
      })
      .on({
        flag: '--version',
        description: 'Print the version',
        handler: () => { this.#action = () => { this.#print(`${VERSION}\n`); }; },
      })
      .on({
        flag: '-h, --help',
        description: 'Print this help',
        handler: () => { this.#action = () => { this.#print(parser.toString()); }; },
      })
      .separator(EXAMPLES);
  }

  #namingOptions(parser: OptionParser): void {
    parser
      .separator('\nNaming:')
      .on({
        flag: '--extension EXT,...',
        description: `File types to rename (default: ${EXTENSIONS.join(',')})`,
        handler: (value) => { this.#naming.extensions = value.split(',').filter(Boolean); },
      })
      .on({
        flag: '--delimiter CHAR',
        description: 'Character after the track number (default: _)',
        handler: (value) => { this.#naming.delimiter = value; },
      })
      .on({
        flag: '--keep-characters',
        description: 'Keep characters Windows does not allow, and full-width tildes',
        handler: () => { this.#naming.keepCharacters = true; },
      })
      .on({
        flag: '--locale LOCALE',
        description: 'Use the names downloaded songs have in LOCALE, such as ja_JP',
        handler: (value) => { this.#naming.locale = value; },
      });
  }

  #fileOptions(parser: OptionParser): void {
    parser
      .separator('\nInstead of naming:')
      .on({
        flag: '--plan FILE',
        description: 'Make the renames in FILE, one `before<TAB>after` per line',
        handler: (file) => {
          this.#selectFile(file, () => { Application.applyPlan({ file, ...this.#options }); });
        },
      })
      .on({
        flag: '--undo FILE',
        description: 'Take back the renames recorded in the undo log FILE',
        handler: (file) => {
          this.#selectFile(file, () => { Application.undo({ file, ...this.#options }); });
        },
      });
  }

  #selectFile(file: string, action: () => void): void {
    if (this.#file) throw new ParseError('invalid option: --plan and --undo cannot be combined');

    this.#file = file;
    this.#action = action;
  }
}
