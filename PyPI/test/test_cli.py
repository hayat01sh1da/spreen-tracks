from collections.abc import Callable
from pathlib import Path

import pytest

from spreen_tracks import __version__
from spreen_tracks.cli import main

Library = Callable[..., Path]
Tree = Callable[[], dict[str, str]]


def test_dry_run_by_default(library: Library, tree: Tree,
                            capsys: pytest.CaptureFixture[str]) -> None:
    library('A/01 Title.m4a')
    assert main([]) == 0
    assert capsys.readouterr().out.splitlines() == [
        'Target extensions are `.m4a`, `.m4p`, `.mp3`, `.mp4`',
        '========== [DRY RUN] Total Target File Count: 1 ==========',
        '========== [DRY RUN] Renaming: '
        '`A/01 Title.m4a` => `A/01_Title.m4a` ==========',
        '========== [DRY RUN] Done! Total Rename Count: 1 ==========',
    ]
    assert list(tree()) == ['A/01 Title.m4a']


def test_naming_options(library: Library, tree: Tree) -> None:
    library('A/01 T?.m4a', 'A/02 T.mp3', 'A/03 T.mp4')
    assert main(['--extension', '.m4a,.mp3', '--delimiter', '-',
                 '--keep-characters', '--mode', 'e']) == 0
    assert sorted(tree()) == ['A/01-T?.m4a', 'A/02-T.mp3', 'A/03 T.mp4']


def test_locale(song: Callable[..., None],
                capsys: pytest.CaptureFixture[str]) -> None:
    song('01 Sky_ Blue.m4p')
    assert main(['--locale', 'ja_JP']) == 0
    assert ('Renaming: `01 Sky_ Blue.m4p` => `01_\u7A7A~_.m4p`'
            in capsys.readouterr().out)


def test_nothing_to_rename(library: Library,
                           capsys: pytest.CaptureFixture[str]) -> None:
    library('A/01_Title.m4a')
    assert main(['--mode', 'e']) == 0
    assert '[EXECUTION] Nothing to Rename' in capsys.readouterr().out


def test_conflict(library: Library,
                  capsys: pytest.CaptureFixture[str]) -> None:
    library('A/01 Title.m4a', 'A/01_Title.m4a')
    assert main([]) == 1
    assert 'the target already exists' in capsys.readouterr().err


def test_plan_and_undo(library: Library, tree: Tree) -> None:
    root = library('A/x.m4a')
    (root / 'plan.tsv').write_text('A/x.m4a\tB/y.m4a\n', encoding='utf-8')
    assert main(['--plan', 'plan.tsv', '--mode', 'e']) == 0
    assert list(tree()) == ['B/y.m4a']

    log, = root.glob('track-delimiter-undo-*.tsv')
    assert main(['--undo', log.name, '--mode', 'e']) == 0
    assert list(tree()) == ['A/x.m4a']


def test_missing_plan(library: Library,
                      capsys: pytest.CaptureFixture[str]) -> None:
    library()
    assert main(['--plan', 'none.tsv']) == 1
    assert 'none.tsv' in capsys.readouterr().err


@pytest.mark.parametrize('argv', [
    ['--mode', 'a'], ['--plan', 'a', '--undo', 'b']])
def test_invalid_arguments(argv: list[str]) -> None:
    with pytest.raises(SystemExit):
        main(argv)


def test_version(capsys: pytest.CaptureFixture[str]) -> None:
    with pytest.raises(SystemExit) as excinfo:
        main(['--version'])

    assert excinfo.value.code == 0
    assert capsys.readouterr().out == f'{__version__}\n'


def test_help(capsys: pytest.CaptureFixture[str]) -> None:
    with pytest.raises(SystemExit) as excinfo:
        main(['--help'])

    assert excinfo.value.code == 0
    out = capsys.readouterr().out
    for text in ('usage: spreen-tracks [options]', 'Naming:',
                 '--locale LOCALE', 'Instead of naming:', 'General:',
                 'Examples:'):
        assert text in out
