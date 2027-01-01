# frozen_string_literal: true
# rbs_inline: enabled

require_relative 'errors'

module SpreenTracks
  # The naming conventions: how one file or folder name should be spelt.
  class TrackName
    FULL_WIDTH_TILDES = /[\uFF5E\u301C]/ #: Regexp
    FORBIDDEN         = %r{[\\/:*?"<>|\u0000-\u001F]} #: Regexp
    TRACK             = /\A(?:(?<disc>\d{1,2})-)?(?<track>\d{2})\s/ #: Regexp

    # @rbs delimiter: String
    # @rbs keep_characters: bool
    # @rbs return: void
    def initialize(delimiter: '_', keep_characters: false)
      if delimiter.match?(FORBIDDEN)
        raise InvalidDelimiterError, "`#{delimiter}` cannot be used in filenames. Provide another delimiter."
      end

      @delimiter       = delimiter
      @keep_characters = keep_characters
    end

    # Returns the path of the file relative to the folder it is in, which gains
    # a `DiscN/` part unless that folder already is the one of the disc.
    # @rbs filename: String
    # @rbs parent: String
    # @rbs return: String
    def file(filename:, parent: '')
      match = TRACK.match(filename)
      return folder(filename) unless match

      name = folder("#{match[:track]}#{delimiter}#{match.post_match}")
      disc = match[:disc]&.to_i
      return name if disc.nil? || parent.match?(/\ADisc#{disc}(?:\(|\z)/)

      "Disc#{disc}/#{name}"
    end

    # @rbs name: String
    # @rbs return: String
    def folder(name)
      keep_characters ? name : name.gsub(FULL_WIDTH_TILDES, '~').gsub(FORBIDDEN, '_')
    end

    private

    attr_reader :delimiter #: String
    attr_reader :keep_characters #: bool
  end
end
