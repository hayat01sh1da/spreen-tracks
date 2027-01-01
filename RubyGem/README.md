## 1. Environment

- Ruby 4.1.0
- Gemfile 4.1.4
- Bundler 4.1.4

## 2. Installation

```command
$ gem install spreen-tracks
```

For development, install the dependencies via Gemfile and Bundler:

```command
$ bundle install
$ bundle lock --add-checksums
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

As a library:

```ruby
require 'spreen_tracks' # or require 'spreen-tracks'

SpreenTracks::Application.run                                     # dry run
SpreenTracks::Application.run(extensions: ['.mp3'], mode: 'e')    # execute the renames
SpreenTracks::Application.run(locale: 'ja_JP', mode: 'e')         # use the iTunes names of a country
SpreenTracks::Application.apply_plan(file: 'plan.tsv', mode: 'e') # apply your own renames
SpreenTracks::Application.undo(file: 'track-delimiter-undo-….tsv', mode: 'e')
```

Deliberate errors, such as a name clash, descend from `SpreenTracks::Error`.

## 4. Unit Test

```command
$ rake
Run options: --seed 21935

# Running:

.......................................

Finished in 0.056644s, 688.5055 runs/s, 2524.5201 assertions/s.

39 runs, 143 assertions, 0 failures, 0 errors, 0 skips
```

## 5. Static Code Analysis

```command
$ bundle exec rubocop
Inspecting 27 files
...........................

27 files inspected, no offenses detected
```

## 6. Type Checks

```command
$ bundle exec rbs-inline --output sig/generated/ lib test
🎉 Generated 21 RBS files under sig/generated
$ bundle exec steep check
# Type checking files:

..........................................

No type error detected. 🫖
```

## 7. Build

```command
$ gem build spreen-tracks.gemspec
$ gem install ./spreen-tracks-1.0.1.gem
```
