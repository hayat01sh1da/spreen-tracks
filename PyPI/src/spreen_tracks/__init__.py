"""Spreens a music library — the falcon's stoop, then the preen: walks the
current directory for media files and brings the names of the files and their
folders into one consistent shape, checking for clashes first and logging
every rename so that it can be undone."""

from .application import Application
from .errors import (ConflictError, Error, InvalidDelimiterError,
                     InvalidPlanError, VerificationError)

__version__ = '1.0.0'

__all__ = [
    'Application',
    'ConflictError',
    'Error',
    'InvalidDelimiterError',
    'InvalidPlanError',
    'VerificationError',
    '__version__',
]
