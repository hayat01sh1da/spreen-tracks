# frozen_string_literal: true
# rbs_inline: enabled

require 'fileutils'
require 'minitest/autorun'
require 'tmpdir'
require_relative '../lib/spreen_tracks'

# Runs each test in a temporary current directory.
# @rbs module-self Minitest::Test
module LibraryHelper
  TAGS = { "\xA9nam".b => 'Sky: Blue', "\xA9alb".b => 'Blue.', "\xA9ART".b => 'Spitz feat. X', 'aART' => 'Spitz',
           'cnID' => [10].pack('N'), 'plID' => [20].pack('Q>') }.freeze #: Hash[String, String]

  # @rbs return: void
  def setup
    @origin = Dir.pwd
    @root   = Dir.mktmpdir
    Dir.chdir(@root)
  end

  # @rbs return: void
  def teardown
    Dir.chdir(@origin)
    FileUtils.rm_rf(@root)
  end

  private

  # Creates the files, each holding its own path.
  # @rbs *paths: String
  # @rbs return: void
  def library(*paths)
    paths.each do |path|
      FileUtils.mkdir_p(File.dirname(path))
      File.write(path, path)
    end
  end

  # Creates a download that only has tags, after a 64-bit atom to skip.
  # @rbs path: String
  # @rbs tags: Hash[String, String]
  # @rbs return: void
  def song(path, tags = {})
    FileUtils.mkdir_p(File.dirname(path))
    items = TAGS.merge(tags).map { |type, value| atom(type, atom('data', ("\0" * 8).b, value.b)) }
    meta  = atom('meta', ("\0" * 4).b, atom('ilst', *items))
    File.binwrite(path, [1, 'mdat', 20, 'data'].pack('Na4Q>a4') + atom('moov', atom('trak'), atom('udta', meta)))
  end

  # @rbs type: String
  # @rbs *contents: String
  # @rbs return: String
  def atom(type, *contents)
    body = contents.join
    [body.bytesize + 8].pack('N') + type.b + body
  end

  # Runs the block in a library of its own.
  # @rbs *paths: String
  # @rbs &block: () -> void
  # @rbs return: void
  def within_library(*paths)
    Dir.mktmpdir do |root|
      Dir.chdir(root) do
        library(*paths)
        yield
      end
    end
  end

  # @rbs error: singleton(StandardError)
  # @rbs &block: () -> void
  # @rbs return: void
  def assert_raises_silently(error, &)
    capture_io { assert_raises(error, &) }
  end

  # Reads the files back as `{ path => path it was created at }`.
  # @rbs return: Hash[String, String]
  def tree
    files = Dir.glob('**/*', File::FNM_DOTMATCH).select { |path| File.file?(path) && !path.end_with?('.tsv') }
    files.to_h { |path| [path, File.read(path, encoding: 'UTF-8')] }
  end

  # @rbs return: Array[String]
  def logs
    Dir['track-delimiter-undo-*.tsv']
  end
end
