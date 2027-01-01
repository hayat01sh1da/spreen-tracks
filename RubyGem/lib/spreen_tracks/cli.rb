# frozen_string_literal: true
# rbs_inline: enabled

require 'optparse'
require_relative 'version'
require_relative 'application'

module SpreenTracks
  # Command line interface behind the `track-delimiter` executable:
  # `track-delimiter [--extension EXT,...] [--delimiter CHAR] [--keep-characters]
  # [--locale LOCALE] [--mode d|e]`, or `--plan FILE` / `--undo FILE` in place of the naming options.
  class CLI
    MODES = %w[d e].freeze #: Array[String]

    # @rbs argv: Array[String]
    # @rbs return: Integer
    def self.start(argv = ARGV)
      new(argv).run
    end

    # @rbs argv: Array[String]
    # @rbs return: void
    def initialize(argv)
      @argv   = argv.dup
      @naming = {} #: Hash[Symbol, untyped]
      @mode   = 'd'
      @file   = ''
      @action = :organise
    end

    # @rbs return: Integer
    def run
      parser.parse!(argv)
      __send__(action)
    rescue Error, OptionParser::ParseError, SystemCallError => e
      warn e.message
      1
    end

    private

    attr_reader :argv #: Array[String]
    attr_reader :naming #: Hash[Symbol, untyped]
    attr_reader :mode #: String
    attr_reader :file #: String
    attr_reader :action #: Symbol

    # @rbs return: Integer
    def organise
      Application.run(**naming, mode:)
      0
    end

    # @rbs return: Integer
    def apply_plan
      Application.apply_plan(file:, mode:)
      0
    end

    # @rbs return: Integer
    def undo
      Application.undo(file:, mode:)
      0
    end

    # @rbs return: Integer
    def print_version
      puts VERSION
      0
    end

    # @rbs return: Integer
    def print_help
      puts parser
      0
    end

    # @rbs return: OptionParser
    def parser
      @parser ||= OptionParser.new('Usage: track-delimiter [options]') do |opt|
        naming_options(opt)
        locale_option(opt)
        file_options(opt)
        opt.on('--mode MODE', MODES,
               "Execution mode (#{MODES.join(' or ')}, default: d for dry run; e executes)") { |value| @mode = value }
        opt.on('--version', 'Print the version') { @action = :print_version }
        opt.on('-h', '--help', 'Print this help') { @action = :print_help }
      end
    end

    # @rbs opt: OptionParser
    # @rbs return: void
    def naming_options(opt)
      opt.on('--extension EXT,...', Array,
             "Target extensions (default: #{Application::EXTENSIONS.join(',')})") do |value|
        naming[:extensions] = value
      end
      opt.on('--delimiter CHAR', 'Delimiter that replaces the space after the track number (default: _)') do |value|
        naming[:delimiter] = value
      end
      opt.on('--keep-characters', 'Keep full-width tildes and characters Windows does not allow') do
        naming[:keep_characters] = true
      end
    end

    # @rbs opt: OptionParser
    # @rbs return: void
    def locale_option(opt)
      opt.on('--locale LOCALE', 'Rename downloaded songs to their iTunes names in LOCALE, such as ja_JP') do |value|
        naming[:locale] = value
      end
    end

    # @rbs opt: OptionParser
    # @rbs return: void
    def file_options(opt)
      opt.on('--plan FILE', 'Apply the `before<TAB>after` renames listed in FILE instead') do |value|
        select_file(:apply_plan, value)
      end
      opt.on('--undo FILE', 'Take back the renames recorded in the undo log FILE instead') do |value|
        select_file(:undo, value)
      end
    end

    # @rbs action: Symbol
    # @rbs file: String
    # @rbs return: void
    def select_file(action, file)
      raise OptionParser::InvalidOption, '--plan and --undo cannot be combined' unless self.file.empty?

      @action = action
      @file   = file
    end
  end
end
