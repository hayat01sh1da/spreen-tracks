# frozen_string_literal: true
# rbs_inline: enabled

require_relative 'store_helper'

class CLITest < Minitest::Test
  include StoreHelper

  def test_dry_run_by_default
    library('A/01 Title.m4a')
    status, out, = start

    assert_equal(0, status)
    assert_equal(<<~OUT, out)
      Target extensions are `.m4a`, `.m4p`, `.mp3`, `.mp4`
      ========== [DRY RUN] Total Target File Count: 1 ==========
      ========== [DRY RUN] Renaming: `A/01 Title.m4a` => `A/01_Title.m4a` ==========
      ========== [DRY RUN] Done! Total Rename Count: 1 ==========
    OUT
    assert_equal ['A/01 Title.m4a'], tree.keys
  end

  def test_naming_options
    library('A/01 T?.m4a', 'A/02 T.mp3', 'A/03 T.mp4')
    status, = start('--extension', '.m4a,.mp3', '--delimiter', '-', '--keep-characters', '--mode', 'e')

    assert_equal(0, status)
    assert_equal ['A/01-T?.m4a', 'A/02-T.mp3', 'A/03 T.mp4'], tree.keys.sort
  end

  def test_locale
    song('01 Sky_ Blue.m4p')
    status, out, = start('--locale', 'ja_JP')

    assert_equal(0, status)
    assert_match(/Renaming: `01 Sky_ Blue\.m4p` => `01_\u7A7A~_\.m4p`/, out)
  end

  def test_nothing_to_rename
    library('A/01_Title.m4a')
    status, out, = start('--mode', 'e')

    assert_equal(0, status)
    assert_match(/\[EXECUTION\] Nothing to Rename/, out)
  end

  def test_conflict
    library('A/01 Title.m4a', 'A/01_Title.m4a')
    status, _out, err = start

    assert_equal(1, status)
    assert_match(/the target already exists/, err)
  end

  def test_plan_and_undo
    library('A/x.m4a')
    File.write('plan.tsv', "A/x.m4a\tB/y.m4a\n")
    status, = start('--plan', 'plan.tsv', '--mode', 'e')

    assert_equal [0, ['B/y.m4a']], [status, tree.keys]

    status, = start('--undo', logs.fetch(0), '--mode', 'e')

    assert_equal [0, ['A/x.m4a']], [status, tree.keys]
  end

  def test_missing_plan
    status, _out, err = start('--plan', 'none.tsv')

    assert_equal(1, status)
    assert_match(/none\.tsv/, err)
  end

  def test_invalid_arguments
    [['--mode', 'a'], ['--plan', 'a', '--undo', 'b']].each do |argv|
      status, _out, err = start(*argv)

      assert_equal(1, status)
      assert_match(/invalid/, err)
    end
  end

  def test_version
    status, out, = start('--version')

    assert_equal(0, status)
    assert_equal("#{SpreenTracks::VERSION}\n", out)
  end

  def test_help
    status, out, = start('--help')

    assert_equal(0, status)
    assert_match(/Usage: spreen-tracks \[options\]/, out)
    ['Naming:', '--locale LOCALE', 'Instead of naming:', 'General:', 'Examples:'].each do |text|
      assert_includes out, text
    end
  end

  private

  # @rbs *argv: String
  # @rbs return: [Integer, String, String]
  def start(*argv)
    status   = 1
    out, err = capture_io { status = SpreenTracks::CLI.start(argv) }
    [status, out, err]
  end
end
