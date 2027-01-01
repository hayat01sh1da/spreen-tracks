import os
import unicodedata
from collections import Counter
from collections.abc import Sequence


class Snapshot:
    """The paths below the current directory, held in memory so that a whole
    plan can be rehearsed, each rename seeing the outcome of the ones before
    it."""

    def __init__(self) -> None:
        self._folders: dict[str, bool] = {}
        self._folded: Counter[str] = Counter()
        for root, folders, files in os.walk('.'):
            parent = '' if root == '.' else f'{_posix(root)[2:]}/'
            for name in folders:
                link = os.path.islink(os.path.join(root, name))
                self._add(f'{parent}{name}', not link)
            for name in files:
                self._add(f'{parent}{name}', False)

    def media_files(self, extensions: Sequence[str]) -> list[str]:
        """Visible files with one of the extensions, sorted."""
        suffixes = tuple(extension.lower() for extension in extensions)
        return sorted(
            path for path, folder in self._folders.items()
            if not folder and _is_utf8(path)
            and not path.startswith('.') and '/.' not in path
            and path.lower().endswith(suffixes))

    def rename(self, *, before: str, after: str) -> str | None:
        """Rehearses one rename. Returns the reason why it is impossible, if
        any."""
        if before not in self._folders:
            return 'the source does not exist'
        if after.startswith(f'{before}/'):
            return 'the target is inside the source'
        if any(self._folders.get(path) is False for path in ancestors(after)):
            return 'a parent of the target is a file'
        moved = self._remove(before)
        if self._folded[_fold(after)] > 0:
            for path, folder in moved.items():
                self._add(path, folder)
            return 'the target already exists'
        for path, folder in moved.items():
            self._add(f'{after}{path[len(before):]}', folder)
        for path in ancestors(after):
            if path not in self._folders:
                self._add(path, True)
        return None

    def _add(self, path: str, folder: bool) -> None:
        self._folders[path] = folder
        self._folded[_fold(path)] += 1

    def _remove(self, path: str) -> dict[str, bool]:
        moved = {path: self._folders[path]}
        if self._folders[path]:
            moved.update({
                other: folder for other, folder in self._folders.items()
                if other.startswith(f'{path}/')})
        for other in moved:
            del self._folders[other]
            self._folded[_fold(other)] -= 1
        return moved


def ancestors(path: str) -> list[str]:
    parts = path.split('/')
    return ['/'.join(parts[:length]) for length in range(1, len(parts))]


def _posix(path: str) -> str:
    return path.replace(os.sep, '/')


def _is_utf8(path: str) -> bool:
    try:
        path.encode('utf-8')
    except UnicodeEncodeError:
        return False
    return True


def _fold(path: str) -> str:
    """Windows and macOS treat names that differ only in case or in Unicode
    normalisation as the same name, so they clash everywhere."""
    return unicodedata.normalize('NFC', path).lower()
