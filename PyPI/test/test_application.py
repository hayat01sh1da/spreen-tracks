from collections.abc import Callable
from pathlib import Path

import pytest

from spreen_tracks import (Application, ConflictError, InvalidDelimiterError,
                           InvalidPlanError)

Library = Callable[..., Path]
Tree = Callable[[], dict[str, str]]


def test_invalid_mode() -> None:
    with pytest.raises(Application.InvalidModeError) as excinfo:
        Application.run(mode='a')
    assert str(excinfo.value) == (
        'a is invalid mode. Provide either `d`(default) or `e`.')


@pytest.mark.parametrize('delimiter', ['/', '\\', ':', '\t'])
def test_invalid_delimiter(library: Library, delimiter: str) -> None:
    library()
    with pytest.raises(InvalidDelimiterError):
        Application.run(delimiter=delimiter)


def test_dry_run_touches_nothing(library: Library, tree: Tree) -> None:
    root = library('Artist/Album/1-01 Title.m4a')
    Application.run()
    assert list(tree()) == ['Artist/Album/1-01 Title.m4a']
    assert not list(root.glob('*.tsv'))


@pytest.mark.parametrize(('before', 'after'), [
    ('A/01 Title.m4a', 'A/01_Title.m4a'),
    ('A/01 Title.m4p', 'A/01_Title.m4p'),
    ('A/01 Title.MP3', 'A/01_Title.MP3'),
    ('A/01 Title.mp4', 'A/01_Title.mp4'),
    ('A/01 Title.txt', 'A/01 Title.txt'),
    ('A/.hidden/01 Title.m4a', 'A/.hidden/01 Title.m4a'),
    ('A/1-01 Title.m4a', 'A/Disc1/01_Title.m4a'),
    ('A/12-01 Title.m4a', 'A/Disc12/01_Title.m4a'),
    ('A/Disc1/1-01 Title.m4a', 'A/Disc1/01_Title.m4a'),
    ('A/Disc1(BEST)/1-01 Title.m4a', 'A/Disc1(BEST)/01_Title.m4a'),
    ('A/Disc1/2-01 Title.m4a', 'A/Disc1/Disc2/01_Title.m4a'),
    # Only the track number is followed by the delimiter
    ('A/02 Summer of 69 Live.m4a', 'A/02_Summer of 69 Live.m4a'),
    ('A/Summer of 69 Live.m4a', 'A/Summer of 69 Live.m4a'),
    ('A\uFF5EB/C\u301C/01 D\u301C.m4a', 'A~B/C~/01_D~.m4a'),
    ('A: B/01 What?.m4a', 'A_ B/01_What_.m4a'),
])
def test_naming(library: Library, tree: Tree, before: str,
                after: str) -> None:
    library(before)
    Application.run(mode='e')
    assert tree() == {after: before}


def test_options(library: Library, tree: Tree) -> None:
    library('A\u301C/01 What?.mp3', 'A\u301C/01 Title.m4a')
    Application.run(extensions=['.mp3'], delimiter='-', mode='e',
                    keep_characters=True)
    assert sorted(tree()) == ['A\u301C/01 Title.m4a', 'A\u301C/01-What?.mp3']


def test_folders_keep_their_other_files(library: Library, tree: Tree) -> None:
    library('A\u301C/01 Title.m4a', 'A\u301C/cover.jpg')
    Application.run(mode='e')
    assert sorted(tree()) == ['A~/01_Title.m4a', 'A~/cover.jpg']


@pytest.mark.parametrize('paths', [
    ('A/01 Title.m4a', 'A/01_Title.m4a', 'A/02 Other.m4a'),
    ('A/01 Title.m4a', 'A/01_TITLE.m4a'),
    ('A/01 T~.m4a', 'A/01 T\u301C.m4a'),
    ('A~/01_Title.m4a', 'A\u301C/02_Title.m4a'),
    ('A/Disc1', 'A/1-01 Title.m4a'),
])
def test_conflicts_rename_nothing(library: Library, tree: Tree,
                                  paths: tuple[str, ...]) -> None:
    root = library(*paths)
    with pytest.raises(ConflictError):
        Application.run(mode='e')
    assert tree() == {path: path for path in paths}
    assert not list(root.glob('*.tsv'))


def test_undo_and_redo(library: Library, tree: Tree) -> None:
    root = library('A\u301C/B\u301C/1-01 T.m4a', 'A\u301C/02 T.m4a')
    before = tree()
    Application.run(mode='e')
    after = tree()
    log, = root.glob('*.tsv')

    Application.undo(str(log))
    assert tree() == after

    Application.undo(str(log), mode='e')
    assert tree() == before
    assert not (root / 'A\u301C/B\u301C/Disc1').exists()

    redo, = set(root.glob('*.tsv')) - {log}
    Application.undo(str(redo), mode='e')
    assert tree() == after


def test_plan(library: Library, tree: Tree) -> None:
    root = library('A/x.m4a', 'A/y.m4a')
    plan = root / 'plan.tsv'
    # The second line takes the name the first one frees; the last one
    # changes only the case
    plan.write_bytes('\uFEFFA/x.m4a\tNew/z.m4a\r\n./A/y.m4a\tA/x.m4a\r\n'
                     'A\ta\r\n'.encode())
    Application.apply_plan(str(plan), mode='e')
    assert tree() == {'New/z.m4a': 'A/x.m4a', 'a/x.m4a': 'A/y.m4a'}


@pytest.mark.parametrize('line', [
    'A/x.m4a', 'A/x.m4a\t', 'A/x.m4a\tB\tC', 'A/x.m4a\t../x.m4a',
    'A/x.m4a\t/x.m4a', 'A/x.m4a\tC:/x.m4a',
])
def test_invalid_plan(library: Library, tree: Tree, line: str) -> None:
    root = library('A/x.m4a')
    (root / 'plan.tsv').write_text(line, encoding='utf-8')
    with pytest.raises(InvalidPlanError):
        Application.apply_plan('plan.tsv', mode='e')
    assert list(tree()) == ['A/x.m4a']


@pytest.mark.parametrize('line', [
    'A/none.m4a\tA/y.m4a', 'A\tA/B', 'A/x.m4a\tA/y.m4a/x.m4a',
])
def test_impossible_plan(library: Library, tree: Tree, line: str) -> None:
    root = library('A/x.m4a', 'A/y.m4a')
    (root / 'plan.tsv').write_text(line, encoding='utf-8')
    with pytest.raises(ConflictError):
        Application.apply_plan('plan.tsv', mode='e')
    assert sorted(tree()) == ['A/x.m4a', 'A/y.m4a']
