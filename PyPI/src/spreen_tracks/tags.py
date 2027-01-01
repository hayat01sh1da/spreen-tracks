from __future__ import annotations

from io import BytesIO
from typing import BinaryIO

Range = tuple[int, int]

TITLE = b'\xa9nam'
ALBUM = b'\xa9alb'
ARTIST = b'\xa9ART'
ALBUM_ARTIST = b'aART'


class Tags:
    """What iTunes wrote into a song it downloaded: the catalogue IDs, which
    are the same in every country, and the names the song was downloaded
    under."""

    @classmethod
    def read(cls, path: str) -> Tags | None:
        """Returns nothing unless the file is a download, which has both
        IDs."""
        with open(path, 'rb') as file:
            tags = cls(file)
        return tags if tags.track_id and tags.album_id else None

    def __init__(self, file: BinaryIO) -> None:
        self._file = file
        # Everything else is in `moov`, and one large read is faster than many.
        start, end = self._find((0, file.seek(0, 2)), b'moov')
        self._file = BytesIO(self._read(start, end - start))
        start, end = self._find(self._find((0, end - start), b'udta'), b'meta')
        # The atoms in `meta` come after four bytes of its own.
        self._list = self._find((start + 4, end), b'ilst')
        self.track_id = int.from_bytes(self._value(b'cnID'), 'big')
        self.album_id = int.from_bytes(self._value(b'plID'), 'big')
        self.title = self._text(TITLE)
        self.album = self._text(ALBUM)
        self.artist = self._text(ALBUM_ARTIST) or self._text(ARTIST)

    # private

    def _text(self, name: bytes) -> str:
        try:
            return self._value(name).decode('utf-8')
        except UnicodeDecodeError:
            return ''

    def _value(self, name: bytes) -> bytes:
        """Returns the value of a tag, which comes after eight bytes
        describing it."""
        start, end = self._find(self._find(self._list, name), b'data')
        return self._read(start + 8, end - start - 8)

    def _find(self, atoms: Range, name: bytes) -> Range:
        """Returns where the content of the first atom of the name starts and
        ends, an empty range if there is none."""
        start, end = atoms
        while start + 8 <= end:
            header, size = self._measure(start, end)
            if size < header or start + size > end:
                break
            if self._read(start + 4, 4) == name:
                return start + header, start + size
            start += size
        return 0, 0

    def _measure(self, start: int, end: int) -> Range:
        """Returns the length of the header of an atom and of the whole
        atom."""
        size = int.from_bytes(self._read(start, 4), 'big')
        if size == 0:
            return 8, end - start
        if size == 1:
            return 16, int.from_bytes(self._read(start + 8, 8), 'big')
        return 8, size

    def _read(self, start: int, length: int) -> bytes:
        if length <= 0:
            return b''
        self._file.seek(start)
        return self._file.read(length)
