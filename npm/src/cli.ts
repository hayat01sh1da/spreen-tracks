import { Application, EXTENSIONS } from './application.ts';
import type { NamingOptions } from './application.ts';
import { SpreenTracksError } from './errors.ts';
import { OptionParser, ParseError } from './option-parser.ts';
import type { Streams } from './streams.ts';
import { isSystemError } from './system-error.ts';
import { VERSION } from './version.ts';

const MODES = ['d', 'e'] as const;

/**
 * Command line interface behind the `track-delimiter` executable:
 * `track-delimiter [--extension EXT,...] [--delimiter CHAR] [--keep-characters]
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
  static start(argv: readonly string[] = process.argv.slice(2), streams: Streams = process): number {
    return new CLI(argv, streams).run();
  }

  constructor(argv: readonly string[], streams: Streams = process) {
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
    const parser = new OptionParser('Usage: track-delimiter [options]');
    this.#namingOptions(parser);
    this.#fileOptions(parser);
    return parser
      .on('--mode MODE', `Execution mode (${MODES.join(' or ')}, default: d for dry run; e executes)`, (value) => {
        this.#mode = value;
      }, MODES)
      .on('--version', 'Print the version', () => { this.#action = () => { this.#print(`${VERSION}\n`); }; })
      .on('-h, --help', 'Print this help', () => { this.#action = () => { this.#print(parser.toString()); }; });
  }

  #namingOptions(parser: OptionParser): void {
    parser
      .on('--extension EXT,...', `Target extensions (default: ${EXTENSIONS.join(',')})`, (value) => {
        this.#naming.extensions = value.split(',').filter(Boolean);
      })
      .on('--delimiter CHAR', 'Delimiter that replaces the space after the track number (default: _)', (value) => {
        this.#naming.delimiter = value;
      })
      .on('--keep-characters', 'Keep full-width tildes and characters Windows does not allow', () => {
        this.#naming.keepCharacters = true;
      })
      .on('--locale LOCALE', 'Rename downloaded songs to their iTunes names in LOCALE, such as ja_JP', (value) => {
        this.#naming.locale = value;
      });
  }

  #fileOptions(parser: OptionParser): void {
    parser
      .on('--plan FILE', 'Apply the `before<TAB>after` renames listed in FILE instead', (value) => {
        this.#selectFile(value, () => { Application.applyPlan({ file: value, ...this.#options }); });
      })
      .on('--undo FILE', 'Take back the renames recorded in the undo log FILE instead', (value) => {
        this.#selectFile(value, () => { Application.undo({ file: value, ...this.#options }); });
      });
  }

  #selectFile(file: string, action: () => void): void {
    if (this.#file) throw new ParseError('invalid option: --plan and --undo cannot be combined');

    this.#file = file;
    this.#action = action;
  }
}
