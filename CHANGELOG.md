# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).  
One repository hosts three packages, so releases are tagged per ecosystem (`ruby-vX.Y.Z` for the RubyGems gem, `python-vX.Y.Z` for the PyPI library, `npm-vX.Y.Z` for the npm package).

## [2.0.0] - 2027-01-01

The first release that the RubyGems gem, the PyPI library and the npm package share. They can now name songs in another locale, and the command is called `spreen-tracks`. Existing commands keep working. Library methods with several arguments now take them by name, which breaks some existing calls.

### 1. Added

- `--locale LOCALE` for all three packages: renames songs downloaded from iTunes or Apple Music, with their album and artist folders, to the names they have in the iTunes Store of another country (`Spitz/kettle/01 Chicchana Muteki.m4p` -> `スピッツ/kettle/01_ちっちゃな無敵.m4p` with `ja_JP`). Names that do not match the tags stay. Without the option, no tags are read and nothing is sent.
- The command `spreen-tracks`, named after the package. `track-delimiter` stays as another name for it, and undo logs keep their names.
- Library: `locale` for `Application.run`, and the errors `InvalidLocaleError` and `StoreError`.

### 2. Changed

- **Breaking (library):** methods with more than one argument take all of them by name, so that a call says what each value is.
  - RubyGems: `Application.apply_plan(file: 'plan.tsv', mode: 'e')` and `Application.undo(file: 'log.tsv', mode: 'e')` instead of a positional file.
  - PyPI: `Application.apply_plan(file='plan.tsv', mode='e')` and `Application.undo(file='log.tsv', mode='e')`. `Application.run` and `Application` no longer accept positional arguments either.
  - npm: `Application.applyPlan({ file: 'plan.tsv', mode: 'e' })`, `Application.undo({ file: 'log.tsv', mode: 'e' })` and `CLI.start({ argv, streams })`.
- `--help` says what the command does, groups the options and ends with examples. Its content is the same in all three packages.

## [1.0.0] (npm) - 2026-12-31

The first release of the npm package. The RubyGems gem and the PyPI library are unchanged.

### 1. Added

- The npm package `spreen-tracks` with the same command, `track-delimiter`, options and output as the RubyGems gem and the PyPI library.
- A library with type definitions, published as ES modules for Node.js 22.18 or later. It has no runtime dependencies.
- Release automation: `.github/workflows/release--npm.yml` publishes on `npm-v*` tags through npm trusted publishing, with the OIDC grant isolated in an `npm`-environment publish job.

## [1.0.1] - 2026-12-31

A maintenance release for both packages — the `track-delimiter` CLI and the library behaviour are unchanged from 1.0.0.

### 1. Changed

- The `Release - RubyGem` workflow declares the `rubygems` environment, so gem releases are listed under the GitHub deployments like the PyPI ones.
- The daily workflows run [`runtime-and-dependency-bump-action`](https://github.com/hayat01sh1da/runtime-and-dependency-bump-action) instead of the shell scripts under `.github/scripts/`, which are removed.

## [1.0.0] - 2026-12-26

`track-delimiter` now plans, checks, logs and verifies every rename, and covers all the file types iTunes handles. The new defaults rename more than 0.1.2 did, so look at the dry run before the first `--mode e`.

### 1. Added

- `--undo FILE`: every `--mode e` run writes `track-delimiter-undo-<timestamp>.tsv` to the current directory, and this option takes those renames back.
- `--plan FILE`: applies your own `before<TAB>after` renames with the same checks, log and verification.
- `--keep-characters`: turns the new character replacement off.
- Disc numbers of two digits (`12-01 Title.m4a`), and files that already are in their `DiscN` or `DiscN(Name)` folder.
- Library: `Application.apply_plan`, `Application.undo`, and a common `Error` base class (`SpreenTracks::Error` / `spreen_tracks.Error`).

### 2. Changed

- **Breaking:** the default target is `.m4a`, `.m4p`, `.mp3` and `.mp4` instead of `.m4a` only, and extensions match in any letter case. `--extension` accepts a comma-separated list.
- **Breaking:** full-width tildes become `~`, and characters Windows does not allow become `_`, in the names of files and of the folders they are in.
- **Breaking:** a name clash stops the run before the first rename, with exit status 1.
- **Breaking:** a delimiter that cannot be part of a filename is rejected.
- **Breaking (library):** `Application.run` takes `extensions` (a list) instead of `extension` (a string). `Application.new` / `Application()` takes only `mode` and validates it, so `validate_mode!` / `validate_mode` and `replace` are gone.
- The output lists only the files that change, with paths no longer starting with `./`.
- Renamed the GitHub Actions workflows to the job-first naming convention: files `<ecosystem>--<job>.yml` -> `<job>--<ecosystem>.yml` (e.g. `ci--pypi.yml`) and workflow names `<Ecosystem> - <Job>` -> `<Job> - <Ecosystem>` (e.g. `CI - PyPI`), with the README status badges updated to match.
- The release workflows are now `release--rubygem.yml` and `release--pypi.yml`; the RubyGems and PyPI Trusted Publishers are registered against the new filenames.

### 3. Fixed

- A rename silently overwrote a file that already had the target name.
- Any two digits followed by a space were rewritten, not only the track number (`02 Summer of 69 Live.m4a` became `02_Summer of 69_Live.m4a`).

## [0.1.2] - 2026-08-06

A maintenance release for both packages — the `track-delimiter` CLI and the library behaviour are unchanged from 0.1.1.

### 1. Fixed

- `spreen_tracks.__version__` reported `0.1.0` on the `0.1.1` release.  
  The constant in `PyPI/src/spreen_tracks/__init__.py` is declared separately from the packaging metadata in `pyproject.toml`, and the `0.1.1` release bumped only the latter, so the published wheel carried a stale constant. Both now read `0.1.2`.  
  The gem is unaffected: its gemspec reads the `VERSION` constant, so the version has a single source there.

### 2. Changed

- Development toolchain moved to CPython 3.14.7 (`PyPI/.python-version`) and the pinned development dependencies were refreshed (`RubyGem/Gemfile.lock`, `PyPI/requirements.lock`); Gemfile and Bundler moved 4.0.16 -> 4.0.18. Runtime dependencies are unchanged, and the published `requires-python` (`>= 3.10`) and `required_ruby_version` (`>= 3.4`) floors are untouched.
- The per-ecosystem READMEs shipped inside the packages restate the refreshed toolchain versions.

## [0.1.1] - 2026-07-20

### 1. Fixed

- `RubyGem - Release` workflow: `ruby/setup-ruby` now resolves the Ruby version from `RubyGem/.ruby-version` instead of erroring (`input ruby-version needs to be specified…`) when `.ruby-version` existed only at the repository root, so a `ruby-v*` tag push builds and publishes the gem to completion.

### 2. Changed

- Both packages now publish automatically via Trusted Publishing (OIDC) on their release tags (`ruby-vX.Y.Z` / `python-vX.Y.Z`); `PyPI/.python-version` mirrors the RubyGem toolchain scoping for symmetry across the ecosystem directories. The packaged `track-delimiter` CLI and library behaviour are unchanged from 0.1.0 — this is a release-automation maintenance release.

## [0.1.0] - 2026-07-20

### 1. Added

- `track-delimiter` CLI with `--extension` (default `.m4a`), `--delimiter` (default `_`) and `--mode d|e` (dry run by default; `e` executes the renames) flags, plus `--version` and `--help`, replacing the interactive `rake run_itunes_file_delimiter_replacer` / `invoke run_itunes_file_delimiter_replacer` prompts as the packaged entry point (Ruby and Python).
- Ruby gem packaging: `SpreenTracks` module under `RubyGem/lib/`, `require 'spreen-tracks'` shim, `spreen-tracks.gemspec`, `exe/track-delimiter`, and RBS signatures shipped in the gem.
- Python packaging: `spreen_tracks` package under `PyPI/src/`, full PyPI metadata in `pyproject.toml`, `track-delimiter` console script, and the `py.typed` marker.
- CLI test coverage for both implementations alongside the existing application tests.
- The package icon (`assets/spreen-tracks-icon.svg`): the origami falcon stooping from a scattered note into the settled disc across the falcon's-eye stone.

### 2. Changed

- Named the packages **`spreen-tracks`** per the `spreen-<function>` family naming, following the repository rename from `itunes-file-delimiter-replacers` (2026-07-17): RubyGem `spreen-tracks` (`SpreenTracks`), PyPI `spreen-tracks` (`spreen_tracks`), CLI `track-delimiter`.
- Renamed the ecosystem directories and workflow prefixes — `ruby/` → `RubyGem/` (`Ruby - *` → `RubyGem - *` workflows) and `python/` → `PyPI/` (`Python - *` → `PyPI - *`) — aligning the CI and daily-update workflows with the `rubygem--release.yml` / `pypi--release.yml` release-workflow convention.
- Progress output now always prints: the caller-stack test detection (`test_env?` / `_test_env`) is gone, and the tests capture stdout instead.
- READMEs document the packaged installation (`gem install spreen-tracks` / `pipx install spreen-tracks`), the CLI flags, and the origin of the name, and the Actions Status badges point at the renamed repository.

### 3. Removed

- Flat `ruby/src/` and `python/src/application.py` script layouts and the interactive Rake/Invoke tasks (superseded by the packages and the CLI above); the `invoke` dependency is gone.
