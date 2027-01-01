/**
 * Spreens a music library — the falcon's stoop, then the preen: walks the
 * current directory for media files and brings the names of the files and their
 * folders into one consistent shape, checking for clashes first and logging
 * every rename so that it can be undone.
 */
export { Application, InvalidModeError } from './application.ts';
export type { FileOptions, NamingOptions, RunOptions } from './application.ts';
export { CLI } from './cli.ts';
export type { CLIOptions } from './cli.ts';
export {
  ConflictError, InvalidDelimiterError, InvalidLocaleError, InvalidPlanError, SpreenTracksError, StoreError,
  VerificationError,
} from './errors.ts';
export type { Output, Streams } from './streams.ts';
export { VERSION } from './version.ts';
