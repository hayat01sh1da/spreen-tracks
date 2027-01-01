import json
from collections.abc import Callable
from pathlib import Path
from typing import Any

import pytest

from spreen_tracks.store import Store

TAGS = {b'\xa9nam': b'Sky: Blue', b'\xa9alb': b'Blue.',
        b'\xa9ART': b'Spitz feat. X', b'aART': b'Spitz',
        b'cnID': (10).to_bytes(4, 'big'), b'plID': (20).to_bytes(8, 'big')}
ALBUM = {'wrapperType': 'collection', 'collectionId': 20,
         'collectionName': '\u9752 / \u7A7A...',
         'artistName': '\u30B9\u30D4\u30C3\u30C4'}
SONG = {'wrapperType': 'track', 'trackId': 10, 'collectionId': 20,
        'trackName': '\u7A7A\uFF5E?'}


@pytest.fixture
def library(tmp_path: Path,
            monkeypatch: pytest.MonkeyPatch) -> Callable[..., Path]:
    """Creates the files, each holding its own path, in a temporary current
    directory."""
    monkeypatch.chdir(tmp_path)

    def create(*paths: str) -> Path:
        for path in paths:
            file = tmp_path / path
            file.parent.mkdir(parents=True, exist_ok=True)
            file.write_text(path, encoding='utf-8')
        return tmp_path

    return create


@pytest.fixture
def tree(tmp_path: Path) -> Callable[[], dict[str, str]]:
    """Reads the files back as `{path: path it was created at}`."""
    def read() -> dict[str, str]:
        return {
            file.relative_to(tmp_path).as_posix():
                file.read_text(encoding='utf-8')
            for file in tmp_path.rglob('*')
            if file.is_file() and file.suffix != '.tsv'}

    return read


def _atom(name: bytes, *contents: bytes) -> bytes:
    body = b''.join(contents)
    return (len(body) + 8).to_bytes(4, 'big') + name + body


@pytest.fixture
def song(library: Callable[..., Path]) -> Callable[..., None]:
    """Creates a download that only has tags, after a 64-bit atom to skip."""
    def create(path: str, tags: dict[bytes, bytes] | None = None) -> None:
        items = [_atom(name, _atom(b'data', bytes(8), value))
                 for name, value in {**TAGS, **(tags or {})}.items()]
        meta = _atom(b'meta', bytes(4), _atom(b'ilst', *items))
        skipped = b'\0\0\0\1mdat' + (20).to_bytes(8, 'big') + b'data'
        file = library(path) / path
        file.write_bytes(
            skipped + _atom(b'moov', _atom(b'trak'), _atom(b'udta', meta)))

    return create


class FakeStore:
    """Answers lookups in place of the iTunes Store."""

    def __init__(self) -> None:
        self.urls: list[str] = []
        self.body = ''
        self.offer(ALBUM, SONG)

    def offer(self, *records: dict[str, Any]) -> None:
        self.body = json.dumps({'results': records})

    def get(self, url: str) -> str:
        self.urls.append(url)
        return self.body


@pytest.fixture(autouse=True)
def store(monkeypatch: pytest.MonkeyPatch) -> FakeStore:
    fake = FakeStore()
    monkeypatch.setattr(Store, 'get', staticmethod(fake.get))
    return fake
