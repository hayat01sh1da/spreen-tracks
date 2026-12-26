import os
import re
from datetime import datetime

from .errors import VerificationError
from .plan import Renames


class Renamer:
    """Applies renames on disk, logging each one for undo and verifying it."""

    def __init__(self) -> None:
        timestamp = datetime.now().strftime('%Y%m%d-%H%M%S-%f')
        self.log_path = f'track-delimiter-undo-{timestamp}.tsv'

    def apply(self, renames: Renames) -> None:
        with open(self.log_path, 'x', encoding='utf-8') as log:
            for before, after in renames:
                size = _size_of(before)
                os.makedirs(os.path.dirname(after) or '.', exist_ok=True)
                os.rename(before, after)
                log.write(f'{after}\t{before}\n')
                log.flush()
                if _size_of(after) != size:
                    raise VerificationError(
                        f'`{after}` changed while it was renamed')

    def remove_empty_discs(self, renames: Renames) -> None:
        """Removes the `DiscN/` folders that undoing the renames left
        empty."""
        for folder in {os.path.dirname(before) for before, _ in renames}:
            if (re.fullmatch(r'Disc[0-9]+', os.path.basename(folder))
                    and os.path.isdir(folder) and not os.listdir(folder)):
                os.rmdir(folder)


def _size_of(path: str) -> int | None:
    return None if os.path.isdir(path) else os.path.getsize(path)
