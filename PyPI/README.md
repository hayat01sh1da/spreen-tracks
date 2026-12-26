## 1. Environment

- Python 3.14.11
- pip 26.3.1

## 2. Installation

```command
$ pipx install spreen-tracks
```

(`pip install spreen-tracks` works too if you prefer managing the environment yourself.)

For development, install the dependencies via requirements.txt:

```command
$ pip install -r requirements.txt
```

## 3. Execution

Run the command inside your music directory — with no options it dry-runs, printing every rename it would perform without touching a file:

```command
$ cd ~/Music
$ track-delimiter
Target extensions are `.m4a`, `.m4p`, `.mp3`, `.mp4`
========== [DRY RUN] Total Target File Count: 2 ==========
========== [DRY RUN] Renaming: `Artist/Album/1-01 Title.m4a` => `Artist/Album/Disc1/01_Title.m4a` ==========
========== [DRY RUN] Renaming: `Artist/Album/1-02 Title.m4a` => `Artist/Album/Disc1/02_Title.m4a` ==========
========== [DRY RUN] Done! Total Rename Count: 2 ==========
```

When the plan looks right, execute it with `--mode e`. The run writes an undo log to the current directory:

```command
$ track-delimiter --mode e
$ track-delimiter --extension .mp3,.mp4 --delimiter - --mode e
$ track-delimiter --undo track-delimiter-undo-<timestamp>.tsv --mode e
```

All options, naming rules and safety checks are described in the [project README](https://github.com/hayat01sh1da/spreen-tracks#3-options).

As a library:

```python
from spreen_tracks import Application

Application.run()                                        # dry run
Application.run(extensions=['.mp3'], mode='e')           # execute the renames
Application.apply_plan('plan.tsv', mode='e')             # apply your own renames
Application.undo('track-delimiter-undo-….tsv', mode='e')
```

Deliberate errors, such as a name clash, descend from `spreen_tracks.Error`.

## 4. Unit Test

```command
$ pytest
============================= test session starts ==============================
platform linux -- Python 3.14.11, pytest-9.1.1, pluggy-1.6.0
rootdir: spreen-tracks/PyPI
configfile: pyproject.toml
collected 48 items

test/test_application.py .......................................         [ 81%]
test/test_cli.py .........                                              [100%]

============================== 48 passed in 0.13s ==============================
```

## 5. Static Code Analysis

```command
$ flake8 .
$ autoflake8 --in-place --remove-duplicate-keys --remove-unused-variables --recursive .
$ autopep8 --in-place --aggressive --aggressive --recursive .
```

## 6. Type Checks

```command
$ mypy .
Success: no issues found in 11 source files
```

## 7. Build

```command
$ python -m build
$ pipx install ./dist/spreen_tracks-1.0.0-py3-none-any.whl
```
