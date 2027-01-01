# frozen_string_literal: true
# rbs_inline: enabled

module SpreenTracks
  # The paths below the current directory, held in memory so that a whole plan
  # can be rehearsed, each rename seeing the outcome of the ones before it.
  class Snapshot
    # @rbs return: void
    def initialize
      @folders = {} #: Hash[String, bool]
      @folded  = Hash.new(0) #: Hash[String, Integer]
      parents  = Dir.glob('**/', File::FNM_DOTMATCH).to_h { |path| [path.delete_suffix('/'), true] }
      Dir.glob('**/*', File::FNM_DOTMATCH) { |path| add(path, parents.key?(path)) unless path == '.' }
    end

    # Visible files with one of the extensions, sorted.
    # @rbs extensions: Array[String]
    # @rbs return: Array[String]
    def media_files(extensions)
      suffixes = extensions.map(&:downcase)
      folders.filter_map do |path, folder|
        next if folder || !path.valid_encoding? || path.match?(%r{(?:\A|/)\.})

        path if path.downcase.end_with?(*suffixes)
      end.sort
    end

    # Rehearses one rename. Returns the reason why it is impossible, if any.
    # @rbs before: String
    # @rbs after: String
    # @rbs return: String?
    def rename(before:, after:)
      obstacle = obstacle(before, after)
      return obstacle if obstacle

      moved = remove(before)
      free  = folded[fold(after)].zero?
      moved.each { |path, folder| add("#{free ? after : before}#{path.delete_prefix(before)}", folder) }
      return 'the target already exists' unless free

      ancestors(after).each { |path| add(path, true) unless folders.key?(path) }
      nil
    end

    private

    attr_reader :folders #: Hash[String, bool]
    attr_reader :folded #: Hash[String, Integer]

    # @rbs before: String
    # @rbs after: String
    # @rbs return: String?
    def obstacle(before, after)
      if !folders.key?(before)
        'the source does not exist'
      elsif after.start_with?("#{before}/")
        'the target is inside the source'
      elsif ancestors(after).any? { |path| folders[path] == false }
        'a parent of the target is a file'
      end
    end

    # @rbs path: String
    # @rbs folder: bool
    # @rbs return: void
    def add(path, folder)
      folders[path] = folder
      folded[fold(path)] += 1
    end

    # @rbs path: String
    # @rbs return: Hash[String, bool]
    def remove(path)
      moved = { path => folders.fetch(path) }
      moved.merge!(folders.select { |other, _| other.start_with?("#{path}/") }) if folders[path]
      moved.each_key do |other|
        folders.delete(other)
        folded[fold(other)] -= 1
      end
      moved
    end

    # Windows and macOS treat names that differ only in case or in Unicode
    # normalisation as the same name, so they clash everywhere.
    # @rbs path: String
    # @rbs return: String
    def fold(path)
      path.valid_encoding? ? path.unicode_normalize(:nfc).downcase : path
    end

    # @rbs path: String
    # @rbs return: Array[String]
    def ancestors(path)
      parts = path.split('/')
      (1...parts.length).map { |length| parts.take(length).join('/') }
    end
  end
end
