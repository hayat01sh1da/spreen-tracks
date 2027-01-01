from collections.abc import Callable
from pathlib import Path

import pytest
from conftest import ALBUM, SONG, FakeStore

from spreen_tracks.localiser import Localiser
from spreen_tracks.store import Store

Library = Callable[..., Path]
Song = Callable[..., None]

ALBUM_NAME = '\u9752 _ \u7A7A.._'
ARTIST_NAME = '\u30B9\u30D4\u30C3\u30C4'
LONG = 'A Title That Is Much Longer Than iTunes Allows'

# File => new names of the file, its album folder and its artist folder
NAMES = {
    'Spitz/Blue_/01 Sky_ Blue.m4p':
        ['01 \u7A7A\uFF5E_.m4p', ALBUM_NAME, ARTIST_NAME],
    'Spitz/Blue_/Disc1(A)/1-01_Sky_ Blue.m4p':
        ['1-01_\u7A7A\uFF5E_.m4p', ALBUM_NAME, ARTIST_NAME],
    'Sky_ Blue.m4p': ['\u7A7A\uFF5E_.m4p'],
    # Names that do not match the tags stay
    'Spitz/18_Blue/01 My Sky.m4p': [ARTIST_NAME],
    'Mine/18_Blue/01 My Sky.m4p': [],
}


def localise(*paths: str) -> Localiser:
    return Localiser(paths=paths, store=Store('ja_JP'))


@pytest.mark.parametrize(('path', 'names'), NAMES.items())
def test_names(song: Song, path: str, names: list[str]) -> None:
    song(path)
    assert list(localise(path).names().values()) == names


def test_id_beyond_32_bits(song: Song, store: FakeStore) -> None:
    store.offer(ALBUM, {**SONG, 'collectionId': 99},
                {**SONG, 'trackId': 10 + 2**32, 'trackName': 'New'})
    song('01 Sky_ Blue.m4p')
    assert list(localise('01 Sky_ Blue.m4p').names().values()) == [
        '01 New.m4p']


def test_name_cut_by_itunes(song: Song) -> None:
    cut, short = (f'01 {LONG[:length]}.m4p' for length in (33, 20))
    for path in (cut, short):
        song(path, {b'\xa9nam': LONG.encode()})
    assert list(localise(cut, short).names()) == [cut]


def test_name_too_long_for_a_file(song: Song, store: FakeStore) -> None:
    store.offer(ALBUM, {**SONG, 'trackName': '\u7A7A' * 90})
    song('01 Sky_ Blue.m4p')
    assert localise('01 Sky_ Blue.m4p').names() == {}


def test_folder_whose_songs_disagree(song: Song, store: FakeStore) -> None:
    store.offer(ALBUM, SONG,
                {**ALBUM, 'collectionId': 21, 'collectionName': 'Other'},
                {**SONG, 'trackId': 11, 'collectionId': 21})
    paths = ['Blue_/01 Sky_ Blue.m4p', 'Blue_/02 Sky_ Blue.m4p']
    song(paths[0])
    song(paths[1], {b'cnID': (11).to_bytes(4, 'big'),
                    b'plID': (21).to_bytes(8, 'big')})
    assert list(localise(*paths).names()) == paths


def test_missing_songs(library: Library, song: Song,
                       store: FakeStore) -> None:
    store.offer(ALBUM, {**SONG, 'collectionId': 99})
    library('01 Mine.m4a')
    song('02 Sky_ Blue.m4p')
    localiser = localise('01 Mine.m4a', '02 Sky_ Blue.m4p')
    assert localiser.total == 1
    assert localiser.missing == ['02 Sky_ Blue.m4p']
    assert localiser.names() == {}
