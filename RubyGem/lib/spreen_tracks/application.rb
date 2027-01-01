# frozen_string_literal: true
# rbs_inline: enabled

require_relative 'errors'
require_relative 'localiser'
require_relative 'plan'
require_relative 'renamer'
require_relative 'snapshot'
require_relative 'store'
require_relative 'track_name'

module SpreenTracks
  # Organises the names of the media files below the current directory: plans
  # every rename, rehearses the plan to find clashes, and only then applies it.
  class Application
    class InvalidModeError < Error; end

    EXTENSIONS = %w[.m4a .m4p .mp3 .mp4].freeze #: Array[String]

    # @rbs extensions: Array[String]
    # @rbs delimiter: String
    # @rbs mode: String
    # @rbs keep_characters: bool
    # @rbs locale: String?
    # @rbs return: void
    def self.run(extensions: EXTENSIONS, delimiter: '_', mode: 'd', keep_characters: false, locale: nil)
      application = new(mode:)
      track_name  = TrackName.new(delimiter:, keep_characters:)
      application.organise(extensions:, track_name:, locale:)
    end

    # Applies the renames listed in a file as `before<TAB>after` lines.
    # @rbs file: String
    # @rbs mode: String
    # @rbs return: void
    def self.apply_plan(file:, mode: 'd')
      new(mode:).rename(renames: Plan.load(file))
    end

    # Takes back the renames recorded in an undo log.
    # @rbs file: String
    # @rbs mode: String
    # @rbs return: void
    def self.undo(file:, mode: 'd')
      new(mode:).rename(renames: Plan.load_undo(file), undo: true)
    end

    # @rbs mode: String
    # @rbs return: void
    def initialize(mode: 'd')
      unless %w[d e].include?(mode)
        raise InvalidModeError, "#{mode} is invalid mode. Provide either `d`(default) or `e`."
      end

      @mode     = mode
      @snapshot = Snapshot.new
    end

    # @rbs extensions: Array[String]
    # @rbs track_name: TrackName
    # @rbs locale: String?
    # @rbs return: void
    def organise(extensions:, track_name:, locale: nil)
      store = Store.new(locale) if locale
      paths = snapshot.media_files(extensions)
      puts "Target extensions are #{extensions.map { |extension| "`#{extension}`" }.join(', ')}"
      announce "Total Target File Count: #{paths.length}"
      rename(renames: Plan.build(paths:, track_name:, names: store ? localise(paths, store) : {}))
    end

    # @rbs renames: Array[[String, String]]
    # @rbs undo: bool
    # @rbs return: void
    def rename(renames:, undo: false)
      return announce('Nothing to Rename') if renames.empty?

      renames.each { |before, after| announce "Renaming: `#{before}` => `#{after}`" }
      rehearse!(renames)
      apply(renames, undo:) if mode == 'e'
      announce "Done! Total Rename Count: #{renames.length}"
    end

    private

    attr_reader :mode #: String
    attr_reader :snapshot #: Snapshot

    # @rbs paths: Array[String]
    # @rbs store: Store
    # @rbs return: Hash[String, String]
    def localise(paths, store)
      localiser = Localiser.new(paths:, store:)
      missing   = localiser.missing
      announce "Found in iTunes Store: #{localiser.total - missing.length} of #{localiser.total} Downloaded Songs"
      missing.each { |path| announce "Not Found in iTunes Store: `#{path}`" }
      localiser.names
    end

    # @rbs renames: Array[[String, String]]
    # @rbs return: void
    def rehearse!(renames)
      conflicts = renames.filter_map do |before, after|
        reason = "#{before}#{after}".match?(/[\t\r\n]/) ? 'the name has a tab or a line break' : nil
        reason ||= snapshot.rename(before:, after:)
        "- `#{before}` => `#{after}`: #{reason}" if reason
      end
      return if conflicts.empty?

      raise ConflictError, "Nothing was renamed because of #{conflicts.length} conflict(s):\n#{conflicts.join("\n")}"
    end

    # @rbs renames: Array[[String, String]]
    # @rbs undo: bool
    # @rbs return: void
    def apply(renames, undo:)
      renamer = Renamer.new
      announce "Undo Log: `#{renamer.log_path}`"
      renamer.apply(renames)
      renamer.remove_empty_discs(renames) if undo
    end

    # @rbs message: String
    # @rbs return: void
    def announce(message)
      puts "========== [#{mode == 'e' ? 'EXECUTION' : 'DRY RUN'}] #{message} =========="
    end
  end
end
