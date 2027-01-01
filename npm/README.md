## 1. Environment

- Node.js v26.15.1
- pnpm 12.31.0

## 2. Installation

```command
$ npm install --global spreen-tracks
```

Or run it without installing: `npx spreen-tracks`.  
Requires Node.js 22.18 or later.

For development, install the dependencies with pnpm:

```command
$ pnpm install
```

## 3. Execution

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

When the plan looks right, execute it with `--mode e`. The run writes an undo log to the current directory:

```command
$ spreen-tracks --mode e
$ spreen-tracks --extension .mp3,.mp4 --delimiter - --mode e
$ spreen-tracks --locale ja_JP --mode e
$ spreen-tracks --undo track-delimiter-undo-<timestamp>.tsv --mode e
```

From top to bottom: rename, rename `.mp3` and `.mp4` files as `01-Title.mp3`, use the Japanese names of downloaded songs, and undo a run.  
The former command name, `track-delimiter`, still works.

All options, naming rules and safety checks are described in the [project README](https://github.com/hayat01sh1da/spreen-tracks#3-options).

As a library (ES modules, with type definitions):

```ts
import { Application } from 'spreen-tracks';

Application.run();                                        // dry run
Application.run({ extensions: ['.mp3'], mode: 'e' });     // execute the renames
Application.run({ locale: 'ja_JP', mode: 'e' });          // use the iTunes names of a country
Application.applyPlan({ file: 'plan.tsv', mode: 'e' });   // apply your own renames
Application.undo({ file: 'track-delimiter-undo-….tsv', mode: 'e' });
```

Deliberate errors, such as a name clash, descend from `SpreenTracksError`.

## 4. Unit Test

```command
$ pnpm test
```

## 5. Static Code Analysis

```command
$ pnpm lint
```

## 6. Type Checks

```command
$ pnpm typecheck
```

## 7. Build & Release

```command
$ pnpm pack
$ npm install --global ./spreen-tracks-2.0.0.tgz
```

Releases are tagged `npm-vX.Y.Z`; update [CHANGELOG.md](https://github.com/hayat01sh1da/spreen-tracks/blob/master/CHANGELOG.md) with every release.
