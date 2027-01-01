[![Actions Status: CI - npm](https://github.com/hayat01sh1da/spreen-tracks/workflows/CI%20-%20npm/badge.svg)](https://github.com/hayat01sh1da/spreen-tracks/actions?query=workflow%3A%22CI%20-%20npm%22)
[![Actions Status: CI - PyPI](https://github.com/hayat01sh1da/spreen-tracks/workflows/CI%20-%20PyPI/badge.svg)](https://github.com/hayat01sh1da/spreen-tracks/actions?query=workflow%3A%22CI%20-%20PyPI%22)
[![Actions Status: CI - RubyGem](https://github.com/hayat01sh1da/spreen-tracks/workflows/CI%20-%20RubyGem/badge.svg)](https://github.com/hayat01sh1da/spreen-tracks/actions?query=workflow%3A%22CI%20-%20RubyGem%22)
[![Actions Status: CodeQL](https://github.com/hayat01sh1da/spreen-tracks/workflows/CodeQL/badge.svg)](https://github.com/hayat01sh1da/spreen-tracks/actions?query=workflow%3A%22CodeQL%22)
[![Actions Status: Daily Dependencies Update - npm](https://github.com/hayat01sh1da/spreen-tracks/workflows/Daily%20Dependencies%20Update%20-%20npm/badge.svg)](https://github.com/hayat01sh1da/spreen-tracks/actions?query=workflow%3A%22Daily%20Dependencies%20Update%20-%20npm%22)
[![Actions Status: Daily Dependencies Update - PyPI](https://github.com/hayat01sh1da/spreen-tracks/workflows/Daily%20Dependencies%20Update%20-%20PyPI/badge.svg)](https://github.com/hayat01sh1da/spreen-tracks/actions?query=workflow%3A%22Daily%20Dependencies%20Update%20-%20PyPI%22)
[![Actions Status: Daily Dependencies Update - RubyGem](https://github.com/hayat01sh1da/spreen-tracks/workflows/Daily%20Dependencies%20Update%20-%20RubyGem/badge.svg)](https://github.com/hayat01sh1da/spreen-tracks/actions?query=workflow%3A%22Daily%20Dependencies%20Update%20-%20RubyGem%22)
[![Actions Status: Daily README Update](https://github.com/hayat01sh1da/spreen-tracks/workflows/Daily%20README%20Update/badge.svg)](https://github.com/hayat01sh1da/spreen-tracks/actions?query=workflow%3A%22Daily%20README%20Update%22)
[![Actions Status: Daily Runtime Update - npm](https://github.com/hayat01sh1da/spreen-tracks/workflows/Daily%20Runtime%20Update%20-%20npm/badge.svg)](https://github.com/hayat01sh1da/spreen-tracks/actions?query=workflow%3A%22Daily%20Runtime%20Update%20-%20npm%22)
[![Actions Status: Daily Runtime Update - PyPI](https://github.com/hayat01sh1da/spreen-tracks/workflows/Daily%20Runtime%20Update%20-%20PyPI/badge.svg)](https://github.com/hayat01sh1da/spreen-tracks/actions?query=workflow%3A%22Daily%20Runtime%20Update%20-%20PyPI%22)
[![Actions Status: Daily Runtime Update - RubyGem](https://github.com/hayat01sh1da/spreen-tracks/workflows/Daily%20Runtime%20Update%20-%20RubyGem/badge.svg)](https://github.com/hayat01sh1da/spreen-tracks/actions?query=workflow%3A%22Daily%20Runtime%20Update%20-%20RubyGem%22)

# spreen-tracks

<img src="./assets/spreen-tracks-icon.svg" align="center" width="300" alt="spreen-tracks: an origami falcon stooping from a scattered note into the settled disc across a falcon's-eye stone" />

Tidies the names of the music and video files in your iTunes library:

- `1-01 Title.m4a` becomes `Disc1/01_Title.m4a`, with a delimiter of your choice.
- Characters that Windows does not allow are replaced.
- Songs downloaded under English or romaji names can get the names they have in Japan, or in any other country (`--locale`).

Nothing is renamed until you say so. Every run is checked for name clashes first, and logged so that you can undo it.

The tool ships three times with identical behaviour: as the RubyGems gem, the PyPI library and the npm package **`spreen-tracks`**.  
All of them install the same `spreen-tracks` command. Its former name, `track-delimiter`, still works.

## 1. Origin of the Name

**stoop + preen = spreen** — dive on the scattered filenames, then groom them track by track.  
The icon tells the story: the origami falcon (隼 /hayabusa/) mid-stoop across the falcon's-eye stone, diving from the scattered note into the settled disc.

The full legend behind the `spreen` name — the falcon man, the stone in the rice field, and the falcon's-eye quartz — is told in [spreen-wiki's README](https://github.com/hayat01sh1da/spreen-wiki#1-origin-of-the-name).  
spreen-tracks is part of the `spreen-*` toolchain ([spreen-wiki](https://github.com/hayat01sh1da/spreen-wiki), [spreen-pr](https://github.com/hayat01sh1da/spreen-pr), spreen-tracks, [spreen-clean](https://github.com/hayat01sh1da/spreen-clean)): tools that take something scattered and return it settled.

## 2. Quickstart

Install one of the three implementations:

```command
$ gem install spreen-tracks
```

```command
$ pipx install spreen-tracks
```

(`pip install spreen-tracks` works too if you prefer managing the environment yourself.)

```command
$ npm install --global spreen-tracks
```

iTunes provides no user interface to control the delimiter when importing songs from CDs: files land as `Artist/Album/1-01 Title.m4a`, where the `1-` prefix is the disc number.  
Run the command inside your music directory — with no options it dry-runs, printing every rename it would perform without touching a file:

```command
$ cd ~/Music
$ spreen-tracks
Target extensions are `.m4a`, `.m4p`, `.mp3`, `.mp4`
========== [DRY RUN] Total Target File Count: 2 ==========
========== [DRY RUN] Renaming: `Artist/Album/1-01 Title.m4a` => `Artist/Album/Disc1/01_Title.m4a` ==========
========== [DRY RUN] Renaming: `Artist/Album/1-02 Title.m4a` => `Artist/Album/Disc1/02_Title.m4a` ==========
========== [DRY RUN] Done! Total Rename Count: 2 ==========
```

When the plan looks right, execute it:

```command
$ spreen-tracks --mode e
```

|Before |After |
|:-|:-|
|`Artist/Album/1-01 Title.m4a` |`Artist/Album/Disc1/01_Title.m4a` |
|`Artist/Album/01 Title.m4a` |`Artist/Album/01_Title.m4a` |
|`Artist/Album/Disc1(Name)/1-01 Title.m4a` |`Artist/Album/Disc1(Name)/01_Title.m4a` |
|`Artist/Album～/01 Title.m4a` |`Artist/Album~/01_Title.m4a` |
|`Spitz/kettle/01 Chicchana Muteki.m4p` with `--locale ja_JP` |`スピッツ/kettle/01_ちっちゃな無敵.m4p` |

Changed your mind? Take the run back with the log it wrote:

```command
$ spreen-tracks --undo track-delimiter-undo-<timestamp>.tsv --mode e
```

Close iTunes before renaming: it does not follow renamed files and shows "!" for them.

## 3. Options

|What you want |Command |
|:-|:-|
|See what would be renamed |`spreen-tracks` |
|Rename |`spreen-tracks --mode e` |
|Rename `.mp3` files only, as `01-Title.mp3` |`spreen-tracks --extension .mp3 --delimiter - --mode e` |
|Use the Japanese names of downloaded songs |`spreen-tracks --locale ja_JP --mode e` |
|Make your own renames |`spreen-tracks --plan plan.tsv --mode e` |
|Undo a run |`spreen-tracks --undo track-delimiter-undo-<timestamp>.tsv --mode e` |

Leave out `--mode e` to see the plan first.

|Option |Default |Description |
|:-|:-|:-|
|`--extension EXT,...` |`.m4a,.m4p,.mp3,.mp4` |File types to rename, in any letter case |
|`--delimiter CHAR` |`_` |Character after the track number, in place of the space |
|`--keep-characters` |off |Keep the characters that § 3-1 replaces |
|`--locale LOCALE` |- |Use the names downloaded songs have in that language and country, such as `ja_JP` (§ 3-4) |
|`--plan FILE` |- |Make the renames listed in the file instead (§ 3-3) |
|`--undo FILE` |- |Take back the renames recorded in an undo log instead (§ 3-2) |
|`--mode MODE` |`d` |`d` shows the plan (dry run); `e` renames |

Run `spreen-tracks --help` for the full flag list; `--version` prints the version.  
All packages also expose the logic as a library — see the per-language READMEs in § 4.

### 3-1. Naming Rules

- Only a two-digit track number at the start of the name counts, so `02 Summer of 69 Live.m4a` becomes `02_Summer of 69 Live.m4a`.
- Track numbers are never renumbered; gaps stay as they are.
- The full-width `～` (U+FF5E) and `〜` (U+301C) become `~`, and the characters Windows does not allow (`\ / : * ? " < > |`) become `_`, in the names of the files and of the folders they are in.
- Tags are never written. They are only read with `--locale`.

### 3-2. Safety

- The whole plan is rehearsed first. If any target already exists, nothing is renamed and the command exits with 1. Names that differ only in letter case count as the same name, as they do on Windows and macOS.
- `--mode e` writes `track-delimiter-undo-<timestamp>.tsv` to the current directory, one line per rename, and checks that each file kept its size.
- Undo from the same directory, dry run first: `spreen-tracks --undo track-delimiter-undo-<timestamp>.tsv`, then again with `--mode e`. An undo writes a log too, so it can be undone itself.

### 3-3. Your Own Plan

`--plan` takes a UTF-8 file with one `before<TAB>after` pair per line, relative to the current directory. The renames run from top to bottom, so list files before the folders they are in.

```command
$ spreen-tracks --plan plan.tsv
$ spreen-tracks --plan plan.tsv --mode e
```

### 3-4. Names in Another Locale

iTunes names a download after the country of your account, so a Japanese song can arrive as `Spitz/kettle/01 Chicchana Muteki.m4p`.  
`--locale` looks up the names it has in the iTunes Store of another country:

```command
$ spreen-tracks --locale ja_JP
Target extensions are `.m4a`, `.m4p`, `.mp3`, `.mp4`
========== [DRY RUN] Total Target File Count: 1 ==========
========== [DRY RUN] Found in iTunes Store: 1 of 1 Downloaded Songs ==========
========== [DRY RUN] Renaming: `Spitz/kettle/01 Chicchana Muteki.m4p` => `Spitz/kettle/01_ちっちゃな無敵.m4p` ==========
========== [DRY RUN] Renaming: `Spitz` => `スピッツ` ==========
========== [DRY RUN] Done! Total Rename Count: 2 ==========
```

- It covers the file, the album folder and the artist folder of songs downloaded from iTunes or Apple Music, laid out as `Artist/Album/` with or without `DiscN/`. Songs from CDs have no catalogue ID and only follow § 3-1.
- A name is replaced only while it matches the tags, so an album folder called `18_kettle` stays.
- Run it on new downloads. If you edited the tags along with the names, they still match, and the names of the store replace yours, including additions such as `(Remastered 2014)`. Songs from abroad get local names too, such as `ジャスト・オールダー` for `Just Older` with `ja_JP`.
- Songs that the store of that country does not offer are listed and only follow § 3-1.
- If a folder with the new name already exists, nothing is renamed (§ 3-2).
- It needs an internet connection. Only the catalogue IDs of the songs and albums and the locale are sent to Apple. Without `--locale`, nothing is sent.

## 4. Development

- Common environment: WSL (Ubuntu 25.10)
- [Ruby implementation](./RubyGem/README.md) — gem sources under [./RubyGem/](./RubyGem/)
- [Python implementation](./PyPI/README.md) — package sources under [./PyPI/](./PyPI/)
- [Node.js implementation](./npm/README.md) — package sources under [./npm/](./npm/)
- Release notes live in [CHANGELOG.md](./CHANGELOG.md)
