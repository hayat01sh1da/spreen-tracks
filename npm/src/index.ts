/**
 * Spreens a music library — the falcon's stoop, then the preen: walks the
 * current directory for media files and brings the names of the files and their
 * folders into one consistent shape, checking for clashes first and logging
 * every rename so that it can be undone.
 */
export {
  ConflictError, InvalidDelimiterError, InvalidPlanError, SpreenTracksError, VerificationError,
} from './errors.ts';
export { VERSION } from './version.ts';
