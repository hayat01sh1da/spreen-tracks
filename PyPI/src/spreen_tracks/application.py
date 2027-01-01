import re
from collections.abc import Sequence

from . import plan
from .errors import ConflictError, Error
from .renamer import Renamer
from .snapshot import Snapshot
from .track_name import TrackName

EXTENSIONS = ('.m4a', '.m4p', '.mp3', '.mp4')


class Application:
    """Organises the names of the media files below the current directory:
    plans every rename, rehearses the plan to find clashes, and only then
    applies it."""

    class InvalidModeError(Error):
        pass

    @classmethod
    def run(cls, extensions: Sequence[str] = EXTENSIONS, delimiter: str = '_',
            mode: str = 'd', keep_characters: bool = False) -> None:
        application = cls(mode=mode)
        track_name = TrackName(delimiter=delimiter,
                               keep_characters=keep_characters)
        application.organise(extensions, track_name)

    @classmethod
    def apply_plan(cls, file: str, mode: str = 'd') -> None:
        """Applies the renames listed in a file as `before<TAB>after`
        lines."""
        cls(mode=mode).rename(plan.load(file))

    @classmethod
    def undo(cls, file: str, mode: str = 'd') -> None:
        """Takes back the renames recorded in an undo log."""
        cls(mode=mode).rename(plan.load_undo(file), undo=True)

    def __init__(self, mode: str = 'd') -> None:
        if mode not in ('d', 'e'):
            raise self.InvalidModeError(
                f'{mode} is invalid mode. '
                'Provide either `d`(default) or `e`.')
        self._mode = mode
        self._snapshot = Snapshot()

    def organise(self, extensions: Sequence[str],
                 track_name: TrackName) -> None:
        paths = self._snapshot.media_files(extensions)
        targets = ', '.join(f'`{extension}`' for extension in extensions)
        print(f'Target extensions are {targets}')
        self._announce(f'Total Target File Count: {len(paths)}')
        self.rename(plan.build(paths, track_name))

    def rename(self, renames: plan.Renames, undo: bool = False) -> None:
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
