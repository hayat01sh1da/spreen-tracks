# frozen_string_literal: true
# rbs_inline: enabled

require_relative 'tags'
require_relative 'track_name'

module SpreenTracks
  # Finds the names that downloaded songs, their albums and their artists have
  # in the iTunes Store of another country. Only a name that still is the one
  # iTunes gave is replaced, so names chosen by hand stay.
  class Localiser
    TRACK = /\A(?:\d{1,2}-)?\d{2}./ #: Regexp
    DISC  = /\ADisc\d+(?:\(|\z)/ #: Regexp
    # iTunes cuts names at 40 characters, track number and extension included.
    SHORTEST_CUT = 28 #: Integer
    # Most file systems refuse longer names.
    MAXIMUM_BYTES = 255 #: Integer
    # The tag only holds the lower 32 bits of the ID of a song.
    OVERFLOW = 4_294_967_296 #: Integer

    attr_reader :total #: Integer
    attr_reader :missing #: Array[String]

    # @rbs paths: Array[String]
    # @rbs store: Store
    # @rbs return: void
    def initialize(paths:, store:)
      downloads = downloads_in(paths)
      @records  = store.lookup(downloads.flat_map { |_, tags| [*track_ids(tags), tags.album_id] })
      @proposed = {} #: Hash[String, Array[String]]
      @total    = downloads.length
      @missing  = downloads.reject { |_, tags| song(tags) }.map(&:first)
      downloads.each { |path, tags| localise(path, tags) }
    end

    # Returns the new names by path, without folders whose songs disagree.
    # @rbs return: Hash[String, String]
    def names
      proposed.filter_map { |path, names| [path, names.fetch(0)] if names.uniq.one? }.to_h
    end

    private

    attr_reader :records #: Hash[Integer, Hash[String, untyped]]
    attr_reader :proposed #: Hash[String, Array[String]]

    # @rbs paths: Array[String]
    # @rbs return: Array[[String, Tags]]
    def downloads_in(paths)
      paths.filter_map do |path|
        tags = Tags.read(path)
        [path, tags] if tags
      end
    end

    # @rbs tags: Tags
    # @rbs return: Array[Integer]
    def track_ids(tags)
      [tags.track_id, tags.track_id + OVERFLOW]
    end

    # Returns what the store knows about the song, which must be on the same
    # album for the ID to be the right one.
    # @rbs tags: Tags
    # @rbs return: Hash[String, untyped]?
    def song(tags)
      track_ids(tags).filter_map { |id| records[id] }.find { |record| record['collectionId'] == tags.album_id }
    end

    # @rbs path: String
    # @rbs tags: Tags
    # @rbs return: void
    def localise(path, tags)
      song  = song(tags)
      album = records[tags.album_id]
      localise_file(path, tags.title, song['trackName']) if song
      localise_folders(path, tags, album) if song && album
    end

    # @rbs path: String
    # @rbs old: String
    # @rbs new: String
    # @rbs return: void
    def localise_file(path, old, new)
      stem, dot, extension = File.basename(path).rpartition('.')
      number = ['', stem[TRACK].to_s].find { |prefix| same?(stem.delete_prefix(prefix), old) }
      propose(path, "#{number}#{new}#{dot}#{extension}") if number
    end

    # iTunes keeps songs in `Artist/Album/`, here with or without `DiscN/`.
    # @rbs path: String
    # @rbs tags: Tags
    # @rbs album: Hash[String, untyped]
    # @rbs return: void
    def localise_folders(path, tags, album)
      folders = path.split('/')[...-1] || []
      folders.pop if folders.last&.match?(DISC)
      localise_folder(folders, tags.album, album['collectionName'])
      localise_folder(folders[...-1] || [], tags.artist, album['artistName'])
    end

    # @rbs folders: Array[String]
    # @rbs old: String
    # @rbs new: String
    # @rbs return: void
    def localise_folder(folders, old, new)
      propose(folders.join('/'), new.sub(/\.\z/, '_')) if same?(folders.last.to_s, old)
    end

    # @rbs path: String
    # @rbs name: String
    # @rbs return: void
    def propose(path, name)
      name = name.gsub(TrackName::FORBIDDEN, '_').sub(/\A\./, '_')
      (proposed[path] ||= []) << name if name.bytesize <= MAXIMUM_BYTES
    end

    # Whether the name is the one iTunes made of a tag.
    # @rbs name: String
    # @rbs tag: String
    # @rbs return: bool
    def same?(name, tag)
      name = simplify(name)
      tag  = simplify(tag)
      !name.empty? && (name == tag || (name.length >= SHORTEST_CUT && tag.start_with?(name)))
    end

    # @rbs name: String
    # @rbs return: String
    def simplify(name)
      name.unicode_normalize(:nfc).gsub(TrackName::FULL_WIDTH_TILDES, '~')
          .gsub(TrackName::FORBIDDEN, '_').gsub(/\A\.|\.\z/, '_')
    end
  end
end
