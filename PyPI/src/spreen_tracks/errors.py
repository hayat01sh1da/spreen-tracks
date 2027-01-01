class Error(Exception):
    """Everything the library raises on purpose descends from this class."""


class InvalidDelimiterError(Error):
    """The delimiter cannot be part of a filename."""


class InvalidPlanError(Error):
    """A plan or undo log is malformed or reaches outside the current
    directory."""


class InvalidLocaleError(Error):
    """The locale is not a language and a country."""


class StoreError(Error):
    """The iTunes Store could not be asked."""


class ConflictError(Error):
    """The plan cannot be applied as a whole, so nothing was renamed."""


class VerificationError(Error):
    """A renamed file is not what it was before the rename."""
