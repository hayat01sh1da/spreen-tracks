"""Builds the ordered list of `(before, after)` renames: files first, then
folders from the deepest, so that every path is still valid at its turn."""

import re
from collections.abc import Mapping, Sequence

from .errors import InvalidPlanError
from .snapshot import ancestors
from .track_name import TrackName

Renames = list[tuple[str, str]]


def build(*, paths: Sequence[str], track_name: TrackName,
          names: Mapping[str, str] | None = None) -> Renames:
    """`names` holds the names to use instead of the current ones, by
    path."""
    names = names or {}
    files = [(path, _rename_file(path, track_name, names)) for path in paths]
    folders = [
        (path, f'{parent}{track_name.folder(names.get(path, name))}')
        for path in _folders_of(paths)
        for parent, name in [_split(path)]]
    return [(before, after) for before, after in files + folders
            if before != after]


def load(file: str) -> Renames:
    """Reads `before<TAB>after` lines."""
    with open(file, encoding='utf-8-sig', errors='surrogateescape') as f:
        lines = f.read().split('\n')
    renames = []
    for number, line in enumerate(lines, start=1):
        if not line:
            continue
        columns = line.split('\t')
        if len(columns) != 2 or not all(map(_is_inside, columns)):
            raise InvalidPlanError(
                f'{file}:{number}: expected two tab-separated paths inside '
                'the current directory')
        before, after = (path.removeprefix('./') for path in columns)
        renames.append((before, after))
    return renames


def load_undo(file: str) -> Renames:
    """Reads an undo log, whose lines are `after<TAB>before` in the order the
    renames were made, as the plan that takes them back."""
    return load(file)[::-1]


def _rename_file(path: str, track_name: TrackName,
                 names: Mapping[str, str]) -> str:
    parent, name = _split(path)
    folder = parent.rstrip('/').rpartition('/')[2]
    name = names.get(path, name)
    return f'{parent}{track_name.file(filename=name, parent=folder)}'


def _folders_of(paths: Sequence[str]) -> list[str]:
    folders = {folder for path in paths for folder in ancestors(path)}
    return sorted(folders, key=lambda path: (-path.count('/'), path))


def _split(path: str) -> tuple[str, str]:
    parent, slash, name = path.rpartition('/')
    return f'{parent}{slash}', name


def _is_inside(path: str) -> bool:
    try:
        path.encode('utf-8')
    except UnicodeEncodeError:
        return False
    parts = path.removeprefix('./').split('/')
    return (not any(part in ('', '.', '..') for part in parts)
            and not re.match(r'[A-Za-z]:[\\/]', path))
