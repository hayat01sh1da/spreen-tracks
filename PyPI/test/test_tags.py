from collections.abc import Callable
from pathlib import Path

import pytest

from spreen_tracks.tags import Tags

Library = Callable[..., Path]
Song = Callable[..., None]


def read(path: str) -> Tags:
    tags = Tags.read(path)
    assert tags
    return tags


def test_download(song: Song) -> None:
    song('a.m4p')
    tags = read('a.m4p')
    assert (tags.track_id, tags.album_id) == (10, 20)
    assert (tags.title, tags.album, tags.artist) == (
        'Sky: Blue', 'Blue.', 'Spitz')


def test_artist_without_album_artist(song: Song) -> None:
    song('a.m4p', {b'aART': b''})
    assert read('a.m4p').artist == 'Spitz feat. X'


def test_name_that_is_not_utf8(song: Song) -> None:
    song('a.m4p', {b'\xa9nam': b'\xff'})
    assert read('a.m4p').title == ''


@pytest.mark.parametrize('name', [b'cnID', b'plID'])
def test_song_without_an_id(song: Song, name: bytes) -> None:
    song('a.m4a', {name: b''})
    assert Tags.read('a.m4a') is None


def test_other_files(library: Library) -> None:
    library('text.m4a')
    Path('empty.m4a').write_bytes(b'')
    assert Tags.read('text.m4a') is None
    assert Tags.read('empty.m4a') is None
