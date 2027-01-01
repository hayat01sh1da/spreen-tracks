# frozen_string_literal: true
# rbs_inline: enabled

require_relative 'store_helper'

class ApplicationTest < Minitest::Test
  include StoreHelper

  NAMES = {
    'A/01 Title.m4a' => 'A/01_Title.m4a',
    'A/01 Title.m4p' => 'A/01_Title.m4p',
    'A/01 Title.MP3' => 'A/01_Title.MP3',
    'A/01 Title.mp4' => 'A/01_Title.mp4',
    'A/01 Title.txt' => 'A/01 Title.txt',
    'A/.hidden/01 Title.m4a' => 'A/.hidden/01 Title.m4a',
    'A/1-01 Title.m4a' => 'A/Disc1/01_Title.m4a',
    'A/12-01 Title.m4a' => 'A/Disc12/01_Title.m4a',
    'A/Disc1/1-01 Title.m4a' => 'A/Disc1/01_Title.m4a',
    'A/Disc1(BEST)/1-01 Title.m4a' => 'A/Disc1(BEST)/01_Title.m4a',
    'A/Disc1/2-01 Title.m4a' => 'A/Disc1/Disc2/01_Title.m4a',
    # Only the track number is followed by the delimiter
    'A/02 Summer of 69 Live.m4a' => 'A/02_Summer of 69 Live.m4a',
    'A/Summer of 69 Live.m4a' => 'A/Summer of 69 Live.m4a',
    "A\uFF5EB/C\u301C/01 D\u301C.m4a" => 'A~B/C~/01_D~.m4a',
    'A: B/01 What?.m4a' => 'A_ B/01_What_.m4a'
  }.freeze #: Hash[String, String]

  CONFLICTS = [
    ['A/01 Title.m4a', 'A/01_Title.m4a', 'A/02 Other.m4a'],
    ['A/01 Title.m4a', 'A/01_TITLE.m4a'],
    ['A/01 T~.m4a', "A/01 T\u301C.m4a"],
    ['A~/01_Title.m4a', "A\u301C/02_Title.m4a"],
    ['A/Disc1', 'A/1-01 Title.m4a']
  ].freeze #: Array[Array[String]]

  INVALID_PLANS = [
    'A/x.m4a', "A/x.m4a\t", "A/x.m4a\tB\tC", "A/x.m4a\t../x.m4a", "A/x.m4a\t/x.m4a", "A/x.m4a\tC:/x.m4a"
  ].freeze #: Array[String]

  IMPOSSIBLE_PLANS = [
    "A/none.m4a\tA/y.m4a", "A\tA/B", "A/x.m4a\tA/y.m4a/x.m4a"
  ].freeze #: Array[String]

  def test_invalid_mode
    error = assert_raises(SpreenTracks::Application::InvalidModeError) { SpreenTracks::Application.run(mode: 'a') }
    assert_equal('a is invalid mode. Provide either `d`(default) or `e`.', error.message)
  end

  def test_invalid_delimiter
    ['/', '\\', ':', "\t"].each do |delimiter|
      assert_raises(SpreenTracks::InvalidDelimiterError) { SpreenTracks::Application.run(delimiter:) }
    end
  end

  def test_dry_run_touches_nothing
    library('Artist/Album/1-01 Title.m4a')
    capture_io { SpreenTracks::Application.run }

    assert_equal ['Artist/Album/1-01 Title.m4a'], tree.keys
    assert_empty logs
  end

  def test_naming
    NAMES.each do |before, after|
      within_library(before) do
        capture_io { SpreenTracks::Application.run(mode: 'e') }

        assert_equal({ after => before }, tree)
      end
    end
  end

  def test_options
    library("A\u301C/01 What?.mp3", "A\u301C/01 Title.m4a")
    capture_io do
      SpreenTracks::Application.run(extensions: ['.mp3'], delimiter: '-', mode: 'e', keep_characters: true)
    end

    assert_equal ["A\u301C/01 Title.m4a", "A\u301C/01-What?.mp3"], tree.keys.sort
  end

  def test_folders_keep_their_other_files
    library("A\u301C/01 Title.m4a", "A\u301C/cover.jpg")
    capture_io { SpreenTracks::Application.run(mode: 'e') }

    assert_equal ['A~/01_Title.m4a', 'A~/cover.jpg'], tree.keys.sort
  end

  def test_conflicts_rename_nothing
    CONFLICTS.each do |paths|
      within_library(*paths) do
        assert_raises_silently(SpreenTracks::ConflictError) { SpreenTracks::Application.run(mode: 'e') }

        assert_equal paths.to_h { |path| [path, path] }, tree
        assert_empty logs
      end
    end
  end

  def test_undo
    library("A\u301C/B\u301C/1-01 T.m4a", "A\u301C/02 T.m4a")
    before = tree
    capture_io { SpreenTracks::Application.run(mode: 'e') }
    after = tree
    capture_io { SpreenTracks::Application.undo(file: logs.fetch(0)) }

    assert_equal after, tree

    capture_io { SpreenTracks::Application.undo(file: logs.fetch(0), mode: 'e') }

    assert_equal before, tree
    refute_path_exists "A\u301C/B\u301C/Disc1"
  end

  def test_redo
    library("A\u301C/B\u301C/1-01 T.m4a")
    capture_io { SpreenTracks::Application.run(mode: 'e') }
    after = tree
    log   = logs.fetch(0)
    capture_io { SpreenTracks::Application.undo(file: log, mode: 'e') }
    capture_io { SpreenTracks::Application.undo(file: (logs - [log]).fetch(0), mode: 'e') }

    assert_equal after, tree
  end

  def test_plan
    library('A/x.m4a', 'A/y.m4a')
    # The second line takes the name the first one frees; the last one changes only the case
    File.binwrite('plan.tsv', "\uFEFFA/x.m4a\tNew/z.m4a\r\n./A/y.m4a\tA/x.m4a\r\nA\ta\r\n")
    capture_io { SpreenTracks::Application.apply_plan(file: 'plan.tsv', mode: 'e') }

    assert_equal({ 'New/z.m4a' => 'A/x.m4a', 'a/x.m4a' => 'A/y.m4a' }, tree)
  end

  def test_invalid_plan
    library('A/x.m4a')
    INVALID_PLANS.each do |line|
      File.write('plan.tsv', line)
      assert_raises(SpreenTracks::InvalidPlanError, line) do
        SpreenTracks::Application.apply_plan(file: 'plan.tsv', mode: 'e')
      end
    end

    assert_equal ['A/x.m4a'], tree.keys
  end

  def test_impossible_plan
    library('A/x.m4a', 'A/y.m4a')
    IMPOSSIBLE_PLANS.each do |line|
      File.write('plan.tsv', line)
      assert_raises_silently(SpreenTracks::ConflictError) do
        SpreenTracks::Application.apply_plan(file: 'plan.tsv', mode: 'e')
      end
    end

    assert_equal ['A/x.m4a', 'A/y.m4a'], tree.keys.sort
  end

  def test_locale
    song('Spitz/Blue_/1-01 Sky_ Blue.m4p')
    before = media_files
    capture_io { SpreenTracks::Application.run(locale: 'ja_JP', mode: 'e') }

    assert_equal ["\u30B9\u30D4\u30C3\u30C4/\u9752 _ \u7A7A.._/Disc1/01_\u7A7A~_.m4p"], media_files

    capture_io { SpreenTracks::Application.undo(file: logs.fetch(0), mode: 'e') }

    assert_equal before, media_files
  end

  def test_locale_without_the_song
    offer
    song('A/01 Sky_ Blue.m4p')
    library('A/02 Mine.m4a')
    out, = capture_io { SpreenTracks::Application.run(locale: 'en_US', mode: 'e') }

    assert_equal ['A/01_Sky_ Blue.m4p', 'A/02_Mine.m4a'], media_files
    assert_match(/Found in iTunes Store: 0 of 1 Downloaded Songs/, out)
    assert_match(%r{Not Found in iTunes Store: `A/01 Sky_ Blue\.m4p`}, out)
  end

  private

  # @rbs return: Array[String]
  def media_files
    Dir.glob('**/*.m4?')
  end
end
