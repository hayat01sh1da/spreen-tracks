# frozen_string_literal: true
# rbs_inline: enabled

require_relative 'errors'

module SpreenTracks
  # Builds the ordered list of `[before, after]` renames: files first, then
  # folders from the deepest, so that every path is still valid at its turn.
  module Plan
    # @rbs paths: Array[String]
    # @rbs track_name: TrackName
    # @rbs names: Hash[String, String] -- names to use instead of the current ones, by path
    # @rbs return: Array[[String, String]]
    def self.build(paths:, track_name:, names: {})
      files   = paths.map { |path| [path, rename_file(path, track_name, names)] } #: Array[[String, String]]
      folders = folders_of(paths).map do |path|
        parent, name = split(path)
        [path, "#{parent}#{track_name.folder(names.fetch(path, name))}"] #: [String, String]
      end
      (files + folders).reject { |before, after| before == after }
    end

    # Reads `before<TAB>after` lines.
    # @rbs file: String
    # @rbs return: Array[[String, String]]
    def self.load(file)
      lines = File.readlines(file, chomp: true, encoding: 'BOM|UTF-8')
      lines.each_with_index.filter_map do |line, index|
        next if line.empty?

        parse(line) || raise(InvalidPlanError, "#{file}:#{index + 1}: expected two tab-separated paths " \
                                               'inside the current directory')
      end
    end

    # Reads an undo log, whose lines are `after<TAB>before` in the order the
    # renames were made, as the plan that takes them back.
    # @rbs file: String
    # @rbs return: Array[[String, String]]
    def self.load_undo(file)
      load(file).reverse
    end

    # @rbs line: String
    # @rbs return: [String, String]?
    def self.parse(line)
      return unless line.valid_encoding?

      before, after, *rest = line.split("\t", -1)
      return unless before && after && rest.empty? && inside?(before) && inside?(after)

      [before.delete_prefix('./'), after.delete_prefix('./')]
    end
    private_class_method :parse

    # @rbs path: String
    # @rbs track_name: TrackName
    # @rbs names: Hash[String, String]
    # @rbs return: String
    def self.rename_file(path, track_name, names)
      parent, name = split(path)
      "#{parent}#{track_name.file(filename: names.fetch(path, name), parent: File.basename(parent))}"
    end
    private_class_method :rename_file

    # @rbs paths: Array[String]
    # @rbs return: Array[String]
    def self.folders_of(paths)
      folders = paths.flat_map do |path|
        parts = path.split('/')
        (1...parts.length).map { |length| parts.take(length).join('/') }
      end
      folders.uniq.sort_by { |path| [-path.count('/'), path] }
    end
    private_class_method :folders_of

    # @rbs path: String
    # @rbs return: [String, String]
    def self.split(path)
      parent, slash, name = path.rpartition('/')
      ["#{parent}#{slash}", name]
    end
    private_class_method :split

    # @rbs path: String
    # @rbs return: bool
    def self.inside?(path)
      parts = path.delete_prefix('./').split('/', -1)
      parts.any? && !parts.intersect?(['', '.', '..']) && !path.match?(%r{\A[A-Za-z]:[\\/]})
    end
    private_class_method :inside?
  end
end
