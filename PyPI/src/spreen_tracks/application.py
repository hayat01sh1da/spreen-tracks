import re
from collections.abc import Sequence

from . import plan
from .errors import ConflictError, Error
from .localiser import Localiser
from .renamer import Renamer
from .snapshot import Snapshot
from .store import Store
from .track_name import TrackName

EXTENSIONS = ('.m4a', '.m4p', '.mp3', '.mp4')


class Application:
    """Organises the names of the media files below the current directory:
    plans every rename, rehearses the plan to find clashes, and only then
    applies it."""

    class InvalidModeError(Error):
        pass

    @classmethod
    def run(cls, *, extensions: Sequence[str] = EXTENSIONS,
            delimiter: str = '_', mode: str = 'd',
            keep_characters: bool = False, locale: str | None = None) -> None:
        application = cls(mode=mode)
        track_name = TrackName(delimiter=delimiter,
                               keep_characters=keep_characters)
        application.organise(extensions=extensions, track_name=track_name,
                             locale=locale)

    @classmethod
    def apply_plan(cls, *, file: str, mode: str = 'd') -> None:
        """Applies the renames listed in a file as `before<TAB>after`
        lines."""
        cls(mode=mode).rename(renames=plan.load(file))

    @classmethod
    def undo(cls, *, file: str, mode: str = 'd') -> None:
        """Takes back the renames recorded in an undo log."""
        cls(mode=mode).rename(renames=plan.load_undo(file), undo=True)

    def __init__(self, *, mode: str = 'd') -> None:
        if mode not in ('d', 'e'):
            raise self.InvalidModeError(
                f'{mode} is invalid mode. '
                'Provide either `d`(default) or `e`.')
        self._mode = mode
        self._snapshot = Snapshot()

    def organise(self, *, extensions: Sequence[str],
                 track_name: TrackName, locale: str | None = None) -> None:
        store = None if locale is None else Store(locale)
        paths = self._snapshot.media_files(extensions)
        targets = ', '.join(f'`{extension}`' for extension in extensions)
        print(f'Target extensions are {targets}')
        self._announce(f'Total Target File Count: {len(paths)}')
        names = self._localise(paths, store) if store else {}
        self.rename(renames=plan.build(paths=paths, track_name=track_name,
                                       names=names))

    def rename(self, *, renames: plan.Renames, undo: bool = False) -> None:
        if not renames:
            self._announce('Nothing to Rename')
            return
        for before, after in renames:
            self._announce(f'Renaming: `{before}` => `{after}`')
        self._rehearse(renames)
        if self._mode == 'e':
            self._apply(renames, undo)
        self._announce(f'Done! Total Rename Count: {len(renames)}')

    # private

    def _localise(self, paths: Sequence[str], store: Store) -> dict[str, str]:
        localiser = Localiser(paths=paths, store=store)
        total, missing = localiser.total, localiser.missing
        self._announce(f'Found in iTunes Store: {total - len(missing)} of '
                       f'{total} Downloaded Songs')
        for path in missing:
            self._announce(f'Not Found in iTunes Store: `{path}`')
        return localiser.names()

    def _rehearse(self, renames: plan.Renames) -> None:
        conflicts = []
        for before, after in renames:
            if re.search(r'[\t\r\n]', before + after):
                reason: str | None = 'the name has a tab or a line break'
            else:
                reason = self._snapshot.rename(before=before, after=after)
            if reason:
                conflicts.append(f'- `{before}` => `{after}`: {reason}')
        if conflicts:
            raise ConflictError('\n'.join([
                f'Nothing was renamed because of {len(conflicts)} '
                'conflict(s):', *conflicts]))

    def _apply(self, renames: plan.Renames, undo: bool) -> None:
        renamer = Renamer()
        self._announce(f'Undo Log: `{renamer.log_path}`')
        renamer.apply(renames)
        if undo:
            renamer.remove_empty_discs(renames)

    def _announce(self, message: str) -> None:
        label = 'EXECUTION' if self._mode == 'e' else 'DRY RUN'
        print(f'========== [{label}] {message} ==========')
