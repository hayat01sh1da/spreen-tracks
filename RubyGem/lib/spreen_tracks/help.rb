# frozen_string_literal: true
# rbs_inline: enabled

module SpreenTracks
  # The texts around the options in the output of `--help`.
  module Help
    BANNER = <<~TEXT #: String
      Usage: spreen-tracks [options]

      Tidies the names of the music and video files below the current folder,
      such as `1-01 Title.m4a` => `Disc1/01_Title.m4a`.
      Nothing is renamed until you add `--mode e`.
    TEXT

    EXAMPLES = <<~TEXT #: String
      Examples:
          spreen-tracks                            Show what would be renamed
          spreen-tracks --mode e                   Rename
          spreen-tracks --locale ja_JP             Show it with the names in Japan
          spreen-tracks --undo LOG.tsv --mode e    Take back an earlier run
    TEXT
  end
end
