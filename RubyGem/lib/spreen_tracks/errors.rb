# frozen_string_literal: true
# rbs_inline: enabled

module SpreenTracks
  # Everything the library raises on purpose descends from this class.
  class Error < StandardError; end

  # The delimiter cannot be part of a filename.
  class InvalidDelimiterError < Error; end

  # A plan or undo log is malformed or reaches outside the current directory.
  class InvalidPlanError < Error; end

  # The locale is not a language and a country.
  class InvalidLocaleError < Error; end

  # The iTunes Store could not be asked.
  class StoreError < Error; end

  # The plan cannot be applied as a whole, so nothing was renamed.
  class ConflictError < Error; end

  # A renamed file is not what it was before the rename.
  class VerificationError < Error; end
end
