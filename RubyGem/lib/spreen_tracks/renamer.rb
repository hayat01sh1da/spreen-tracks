# frozen_string_literal: true
# rbs_inline: enabled

require 'fileutils'
require_relative 'errors'

module SpreenTracks
  # Applies renames on disk, logging each one for undo and verifying it.
  class Renamer
    attr_reader :log_path #: String

    # @rbs return: void
    def initialize
      @log_path = "track-delimiter-undo-#{Time.now.strftime('%Y%m%d-%H%M%S-%6N')}.tsv"
    end

    # @rbs renames: Array[[String, String]]
    # @rbs return: void
    def apply(renames)
      File.open(log_path, File::WRONLY | File::CREAT | File::EXCL, encoding: 'UTF-8') do |log|
        log.sync = true
        renames.each do |before, after|
          size = size_of(before)
          FileUtils.mkdir_p(File.dirname(after))
          File.rename(before, after)
          log.write("#{after}\t#{before}\n")
          raise VerificationError, "`#{after}` changed while it was renamed" if size_of(after) != size
        end
      end
    end

    # Removes the `DiscN/` folders that undoing the renames left empty.
    # @rbs renames: Array[[String, String]]
    # @rbs return: void
    def remove_empty_discs(renames)
      renames.map { |before, _| File.dirname(before) }.uniq.each do |folder|
        next unless File.basename(folder).match?(/\ADisc\d+\z/) && File.directory?(folder)

        Dir.rmdir(folder) if Dir.empty?(folder)
      end
    end

    private

    # @rbs path: String
    # @rbs return: Integer?
    def size_of(path)
      File.size(path) unless File.directory?(path)
    end
  end
end
