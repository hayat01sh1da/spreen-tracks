"""Command line interface behind the `track-delimiter` executable:
`track-delimiter [--extension EXT,...] [--delimiter CHAR] [--keep-characters]
[--locale LOCALE] [--mode d|e]`, or `--plan FILE` / `--undo FILE` in place of
the naming options."""

import argparse
import io
import sys

from . import __version__
from .application import EXTENSIONS, Application
from .errors import Error


def _build_parser() -> argparse.ArgumentParser:
    parser = argparse.ArgumentParser(
        prog='track-delimiter',
        description='Organise the names of music and video files: plan every '
                    'rename, check the plan for clashes, and log each rename '
                    'for undo.')
    parser.add_argument(
        '--extension', default=','.join(EXTENSIONS), metavar='EXT,...',
        help='Target extensions (default: %(default)s)')
    parser.add_argument(
        '--delimiter', default='_', metavar='CHAR',
        help='Delimiter that replaces the space after the track number '
             '(default: _)')
    parser.add_argument(
        '--keep-characters', action='store_true',
        help='Keep full-width tildes and characters Windows does not allow')
    parser.add_argument(
        '--locale', metavar='LOCALE',
        help='Rename downloaded songs to their iTunes names in LOCALE, such '
             'as ja_JP')
    source = parser.add_mutually_exclusive_group()
    source.add_argument(
        '--plan', metavar='FILE',
        help='Apply the `before<TAB>after` renames listed in FILE instead')
    source.add_argument(
        '--undo', metavar='FILE',
        help='Take back the renames recorded in the undo log FILE instead')
    parser.add_argument(
        '--mode', choices=('d', 'e'), default='d',
        help='Execution mode (default: d for dry run; e executes the renames)')
    parser.add_argument('--version', action='version', version=__version__)
    return parser


def _run(args: argparse.Namespace) -> None:
    if args.plan is not None:
        Application.apply_plan(file=args.plan, mode=args.mode)
    elif args.undo is not None:
        Application.undo(file=args.undo, mode=args.mode)
    else:
        Application.run(extensions=args.extension.split(','),
                        delimiter=args.delimiter, mode=args.mode,
                        keep_characters=args.keep_characters,
                        locale=args.locale)


def main(argv: list[str] | None = None) -> int:
    for stream in (sys.stdout, sys.stderr):
        # A console that cannot show a title must not stop the renames.
        if isinstance(stream, io.TextIOWrapper):
            stream.reconfigure(errors='backslashreplace')
    args = _build_parser().parse_args(argv)
    try:
        _run(args)
    except (Error, OSError) as error:
        print(error, file=sys.stderr)
        return 1
    return 0


if __name__ == '__main__':
    sys.exit(main())
