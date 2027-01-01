import re

import pytest
from conftest import ALBUM, SONG, FakeStore

from spreen_tracks import InvalidLocaleError, StoreError
from spreen_tracks.store import Store


def test_lookup(store: FakeStore) -> None:
    assert Store('ja_JP').lookup([10, 20, 30]) == {20: ALBUM, 10: SONG}
    assert store.urls == ['https://itunes.apple.com/lookup'
                          '?id=10,20,30&country=jp&lang=ja_jp']


def test_batches(store: FakeStore) -> None:
    Store('en_US').lookup([*range(1, 201), 1])
    assert [len(re.findall(r'\d+', url.split('&')[0]))
            for url in store.urls] == [150, 50]


def test_nothing_to_look_up(store: FakeStore) -> None:
    assert Store('ja_JP').lookup([]) == {}
    assert store.urls == []


@pytest.mark.parametrize('locale', ['ja', 'ja-JP', 'ja_JP&x', 'ja_JP\n', ''])
def test_invalid_locale(locale: str) -> None:
    with pytest.raises(InvalidLocaleError):
        Store(locale)


@pytest.mark.parametrize('body', ['<html>', '{}'])
def test_unreadable_answer(store: FakeStore, body: str) -> None:
    store.body = body
    with pytest.raises(StoreError):
        Store('ja_JP').lookup([10])
