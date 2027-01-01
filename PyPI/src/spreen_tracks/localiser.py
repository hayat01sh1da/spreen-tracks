import re
import unicodedata
from collections.abc import Sequence

from .store import Record, Store
from .tags import Tags
from .track_name import FORBIDDEN, FULL_WIDTH_TILDES

TRACK = re.compile(r'(?:[0-9]{1,2}-)?[0-9]{2}.')
DISC = re.compile(r'Disc[0-9]+(?:\(|\Z)')
# iTunes cuts names at 40 characters, track number and extension included.
SHORTEST_CUT = 28
# Most file systems refuse longer names.
MAXIMUM_BYTES = 255
# The tag only holds the lower 32 bits of the ID of a song.
OVERFLOW = 4_294_967_296


class Localiser:
    """Finds the names that downloaded songs, their albums and their artists
    have in the iTunes Store of another country. Only a name that still is the
    one iTunes gave is replaced, so names chosen by hand stay."""

    def __init__(self, *, paths: Sequence[str], store: Store) -> None:
        downloads = [(path, tags) for path in paths
                     if (tags := Tags.read(path))]
        self._records = store.lookup(
            id for _, tags in downloads
            for id in (*_track_ids(tags), tags.album_id))
        self._proposed: dict[str, list[str]] = {}
        self.total = len(downloads)
        self.missing = [path for path, tags in downloads
                        if not self._song(tags)]
        for path, tags in downloads:
            self._localise(path, tags)

    def names(self) -> dict[str, str]:
        """Returns the new names by path, without folders whose songs
        disagree."""
        return {path: names[0] for path, names in self._proposed.items()
                if len(set(names)) == 1}

    # private

    def _song(self, tags: Tags) -> Record | None:
        """Returns what the store knows about the song, which must be on the
        same album for the ID to be the right one."""
        for track_id in _track_ids(tags):
            record = self._records.get(track_id)
            if record and record.get('collectionId') == tags.album_id:
                return record
        return None

    def _localise(self, path: str, tags: Tags) -> None:
        song = self._song(tags)
        album = self._records.get(tags.album_id)
        if song:
            self._localise_file(path, tags.title, song['trackName'])
        if song and album:
            self._localise_folders(path, tags, album)

    def _localise_file(self, path: str, old: str, new: str) -> None:
        stem, dot, extension = path.rpartition('/')[2].rpartition('.')
        match = TRACK.match(stem)
        for number in ('', match[0] if match else ''):
            if _is_same(stem.removeprefix(number), old):
                self._propose(path, f'{number}{new}{dot}{extension}')
                return

    def _localise_folders(self, path: str, tags: Tags,
                          album: Record) -> None:
        """iTunes keeps songs in `Artist/Album/`, here with or without
        `DiscN/`."""
        folders = path.split('/')[:-1]
        if folders and DISC.match(folders[-1]):
            folders.pop()
        self._localise_folder(folders, tags.album, album['collectionName'])
        self._localise_folder(folders[:-1], tags.artist, album['artistName'])

    def _localise_folder(self, folders: list[str], old: str,
                         new: str) -> None:
        if folders and _is_same(folders[-1], old):
            self._propose('/'.join(folders), re.sub(r'\.\Z', '_', new))

    def _propose(self, path: str, name: str) -> None:
        name = re.sub(r'\A\.', '_', FORBIDDEN.sub('_', name))
        if len(name.encode('utf-8')) <= MAXIMUM_BYTES:
            self._proposed.setdefault(path, []).append(name)


def _track_ids(tags: Tags) -> tuple[int, int]:
    return tags.track_id, tags.track_id + OVERFLOW


def _is_same(name: str, tag: str) -> bool:
    """Whether the name is the one iTunes made of a tag."""
    name, tag = _simplify(name), _simplify(tag)
    return name != '' and (
        name == tag or (len(name) >= SHORTEST_CUT and tag.startswith(name)))


def _simplify(name: str) -> str:
    name = FULL_WIDTH_TILDES.sub('~', unicodedata.normalize('NFC', name))
    return re.sub(r'\A\.|\.\Z', '_', FORBIDDEN.sub('_', name))
