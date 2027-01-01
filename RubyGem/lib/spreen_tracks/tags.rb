# frozen_string_literal: true
# rbs_inline: enabled

require 'stringio'

module SpreenTracks
  # What iTunes wrote into a song it downloaded: the catalogue IDs, which are
  # the same in every country, and the names the song was downloaded under.
  class Tags
    TITLE        = "\xA9nam".b.freeze #: String
    ALBUM        = "\xA9alb".b.freeze #: String
    ARTIST       = "\xA9ART".b.freeze #: String
    ALBUM_ARTIST = 'aART' #: String

    attr_reader :track_id #: Integer
    attr_reader :album_id #: Integer

    # Returns nothing unless the file is a download, which has both IDs.
    # @rbs path: String
    # @rbs return: Tags?
    def self.read(path)
      tags = File.open(path, 'rb') { |io| new(io) }
      tags if tags.track_id.positive? && tags.album_id.positive?
    end

    # @rbs io: File
    # @rbs return: void
    def initialize(io)
      @io = io #: File | StringIO
      @list     = load_list
      @track_id = integer(value('cnID'))
      @album_id = integer(value('plID'))
      @names    = [TITLE, ALBUM, ALBUM_ARTIST, ARTIST].to_h { |type| [type, text(type)] } #: Hash[String, String]
    end

    # @rbs return: String
    def title
      names.fetch(TITLE)
    end

    # @rbs return: String
    def album
      names.fetch(ALBUM)
    end

    # @rbs return: String
    def artist
      names.values_at(ALBUM_ARTIST, ARTIST).compact.find { |name| !name.empty? } || ''
    end

    private

    attr_reader :io #: File | StringIO
    attr_reader :list #: [Integer, Integer]
    attr_reader :names #: Hash[String, String]

    # Everything else is in `moov`, and one large read is faster than many.
    # @rbs return: [Integer, Integer]
    def load_list
      from, to = find([0, io.size], 'moov')
      @io      = StringIO.new(read(from, to - from))
      from, to = find(find([0, to - from], 'udta'), 'meta')
      # The atoms in `meta` come after four bytes of its own.
      find([from + 4, to], 'ilst')
    end

    # @rbs type: String
    # @rbs return: String
    def text(type)
      name = value(type).force_encoding(Encoding::UTF_8)
      name.valid_encoding? ? name : ''
    end

    # Returns the value of a tag, which comes after eight bytes describing it.
    # @rbs type: String
    # @rbs return: String
    def value(type)
      from, to = find(find(list, type), 'data')
      read(from + 8, to - from - 8)
    end

    # Returns where the content of the first atom of the type starts and ends,
    # an empty range if there is none.
    # @rbs range: [Integer, Integer]
    # @rbs type: String
    # @rbs return: [Integer, Integer]
    def find(range, type)
      from, to = range
      while from + 8 <= to
        header, size = measure(from, to)
        break if size < header || from + size > to
        return [from + header, from + size] if read(from + 4, 4) == type.b

        from += size
      end
      [0, 0]
    end

    # Returns the length of the header of an atom and of the whole atom.
    # @rbs from: Integer
    # @rbs to: Integer
    # @rbs return: [Integer, Integer]
    def measure(from, to)
      case size = integer(read(from, 4))
      when 0 then [8, to - from]
      when 1 then [16, integer(read(from + 8, 8))]
      else [8, size]
      end
    end

    # @rbs from: Integer
    # @rbs length: Integer
    # @rbs return: String
    def read(from, length)
      return +'' unless length.positive?

      io.seek(from)
      io.read(length) || +''
    end

    # @rbs bytes: String
    # @rbs return: Integer
    def integer(bytes)
      bytes.unpack1('H*').to_s.hex
    end
  end
end
