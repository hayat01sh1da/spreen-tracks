/** Everything the library throws on purpose descends from this class. */
export class SpreenTracksError extends Error {}

/** The delimiter cannot be part of a filename. */
export class InvalidDelimiterError extends SpreenTracksError {}

/** A plan or undo log is malformed or reaches outside the current directory. */
export class InvalidPlanError extends SpreenTracksError {}

/** The plan cannot be applied as a whole, so nothing was renamed. */
export class ConflictError extends SpreenTracksError {}

/** A renamed file is not what it was before the rename. */
export class VerificationError extends SpreenTracksError {}
