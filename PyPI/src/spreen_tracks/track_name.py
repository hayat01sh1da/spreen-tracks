import re

from .errors import InvalidDelimiterError

FULL_WIDTH_TILDES = re.compile('[\uFF5E\u301C]')
FORBIDDEN = re.compile(r'[\\/:*?"<>|\x00-\x1F]')
TRACK = re.compile(
    r'(?:(?P<disc>[0-9]{1,2})-)?(?P<track>[0-9]{2})[ \t\r\n\f\v]')


class TrackName:
    """The naming conventions: how one file or folder name should be spelt."""

    def __init__(self, *, delimiter: str = '_',
                 keep_characters: bool = False) -> None:
        if FORBIDDEN.search(delimiter):
            raise InvalidDelimiterError(
                f'`{delimiter}` cannot be used in filenames. '
                'Provide another delimiter.')
        self._delimiter = delimiter
        self._keep_characters = keep_characters

    def file(self, *, filename: str, parent: str = '') -> str:
        """Returns the path of the file relative to the folder it is in, which
        gains a `DiscN/` part unless that folder already is the one of the
        disc."""
        match = TRACK.match(filename)
        if not match:
            return self.folder(filename)
        name = self.folder(
            f'{match["track"]}{self._delimiter}{filename[match.end():]}')
        if match['disc'] is None:
            return name
        disc = f'Disc{int(match["disc"])}'
        if parent == disc or parent.startswith(f'{disc}('):
            return name
        return f'{disc}/{name}'

    def folder(self, name: str) -> str:
        if self._keep_characters:
            return name
        return FORBIDDEN.sub('_', FULL_WIDTH_TILDES.sub('~', name))
