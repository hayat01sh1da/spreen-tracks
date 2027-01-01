"""Command line interface behind the `spreen-tracks` executable:
`spreen-tracks [--extension EXT,...] [--delimiter CHAR] [--keep-characters]
[--locale LOCALE] [--mode d|e]`, or `--plan FILE` / `--undo FILE` in place of
the naming options."""

import argparse
import io
import sys

from . import __version__
from .application import EXTENSIONS, Application
from .errors import Error


DESCRIPTION = """\
Tidies the names of the music and video files below the current folder,
such as `1-01 Title.m4a` => `Disc1/01_Title.m4a`.
Nothing is renamed until you add `--mode e`."""

EXAMPLES = """\
Examples:
    spreen-tracks                            Show what would be renamed
    spreen-tracks --mode e                   Rename
    spreen-tracks --locale ja_JP             Show it with the names in Japan
    spreen-tracks --undo LOG.tsv --mode e    Take back an earlier run"""


def _build_parser() -> argparse.ArgumentParser:
    parser = argparse.ArgumentParser(
        prog='spreen-tracks', usage='%(prog)s [options]',
        description=DESCRIPTION, epilog=EXAMPLES, add_help=False,
        formatter_class=argparse.RawDescriptionHelpFormatter)
    naming = parser.add_argument_group('Naming')
    naming.add_argument(
        '--extension', default=','.join(EXTENSIONS), metavar='EXT,...',
        help='File types to rename (default: %(default)s)')
    naming.add_argument(
        '--delimiter', default='_', metavar='CHAR',
        help='Character after the track number (default: %(default)s)')
    naming.add_argument(
        '--keep-characters', action='store_true',
        help='Keep characters Windows does not allow, and full-width tildes')
    naming.add_argument(
        '--locale', metavar='LOCALE',
        help='Use the names downloaded songs have in LOCALE, such as ja_JP')
    source = parser.add_argument_group(
        'Instead of naming').add_mutually_exclusive_group()
    source.add_argument(
        '--plan', metavar='FILE',
        help='Make the renames in FILE, one `before<TAB>after` per line')
    source.add_argument(
        '--undo', metavar='FILE',
        help='Take back the renames recorded in the undo log FILE')
    general = parser.add_argument_group('General')
    general.add_argument(
        '--mode', choices=('d', 'e'), default='d', metavar='MODE',
        help='d shows the plan (dry run, default), e renames')
    general.add_argument('--version', action='version', version=__version__,
                         help='Print the version')
    general.add_argument('-h', '--help', action='help',
                         help='Print this help')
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
