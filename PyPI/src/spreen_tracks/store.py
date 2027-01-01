import json
import re
from collections.abc import Iterable
from http.client import HTTPException
from typing import Any
from urllib.error import HTTPError, URLError
from urllib.request import urlopen

from .errors import InvalidLocaleError, StoreError

URL = 'https://itunes.apple.com/lookup'
LOCALE = re.compile(r'([A-Za-z]{2})_([A-Za-z]{2})')
BATCH = 150
TIMEOUT = 60

Record = dict[str, Any]


class Store:
    """The iTunes Store of one country, which knows songs and albums by their
    catalogue IDs. Nothing but the IDs and the locale is sent to it."""

    @staticmethod
    def get(url: str) -> str:
        try:
            with urlopen(url, timeout=TIMEOUT) as response:
                body: bytes = response.read()
        except HTTPError as error:
            raise StoreError(
                f'iTunes Store lookup failed: HTTP {error.code}') from error
        except URLError as error:
            raise StoreError(
                f'iTunes Store lookup failed: {error.reason}') from error
        except (HTTPException, OSError) as error:
            raise StoreError(
                f'iTunes Store lookup failed: {error}') from error
        return body.decode('utf-8', errors='replace')

    def __init__(self, locale: str) -> None:
        match = LOCALE.fullmatch(locale)
        if not match:
            raise InvalidLocaleError(
                f'`{locale}` is invalid locale. '
                'Provide a language and a country, such as `ja_JP`.')
        self._query = f'country={match[2].lower()}&lang={locale.lower()}'

    def lookup(self, ids: Iterable[int]) -> dict[int, Record]:
        """Returns the songs and albums the store offers, by their IDs."""
        unique = list(dict.fromkeys(ids))
        return {
            record.get('trackId') or record.get('collectionId', 0): record
            for start in range(0, len(unique), BATCH)
            for record in self._fetch(unique[start:start + BATCH])}

    # private

    def _fetch(self, ids: list[int]) -> list[Record]:
        joined = ','.join(map(str, ids))
        body = self.get(f'{URL}?id={joined}&{self._query}')
        try:
            records: list[Record] = json.loads(body)['results']
        except (ValueError, KeyError) as error:
            raise StoreError('iTunes Store lookup failed: '
                             'the answer is not readable') from error
        return records
