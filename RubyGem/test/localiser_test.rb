# frozen_string_literal: true
# rbs_inline: enabled

require_relative 'store_helper'
require_relative '../lib/spreen_tracks/localiser'

class LocaliserTest < Minitest::Test
  include StoreHelper

  ALBUM_NAME  = "\u9752 _ \u7A7A.._" #: String
  ARTIST_NAME = "\u30B9\u30D4\u30C3\u30C4" #: String
  LONG        = 'A Title That Is Much Longer Than iTunes Allows' #: String

  # File => new names of the file, its album folder and its artist folder
  NAMES = {
    'Spitz/Blue_/01 Sky_ Blue.m4p' => ["01 \u7A7A\uFF5E_.m4p", ALBUM_NAME, ARTIST_NAME],
    'Spitz/Blue_/Disc1(A)/1-01_Sky_ Blue.m4p' => ["1-01_\u7A7A\uFF5E_.m4p", ALBUM_NAME, ARTIST_NAME],
    'Sky_ Blue.m4p' => ["\u7A7A\uFF5E_.m4p"],
    # Names that do not match the tags stay
    'Spitz/18_Blue/01 My Sky.m4p' => [ARTIST_NAME],
    'Mine/18_Blue/01 My Sky.m4p' => [] #: Array[String]
  }.freeze #: Hash[String, Array[String]]

  def test_names
    NAMES.each do |path, names|
      within_library do
        song(path)

        assert_equal names, localiser(path).names.values, path
      end
    end
  end

  def test_id_beyond_32_bits
    offer(ALBUM, SONG.merge('collectionId' => 99), SONG.merge('trackId' => 4_294_967_306, 'trackName' => 'New'))
    song('01 Sky_ Blue.m4p')

    assert_equal ['01 New.m4p'], localiser('01 Sky_ Blue.m4p').names.values
  end

  def test_name_cut_by_itunes
    cut, short = [33, 20].map { |length| "01 #{LONG[0, length]}.m4p" }
    [cut, short].each { |path| song(path.to_s, "\xA9nam".b => LONG) }

    assert_equal [cut], localiser(cut.to_s, short.to_s).names.keys
  end

  def test_name_too_long_for_a_file
    offer(ALBUM, SONG.merge('trackName' => "\u7A7A" * 90))
    song('01 Sky_ Blue.m4p')

    assert_empty localiser('01 Sky_ Blue.m4p').names
  end

  def test_folder_whose_songs_disagree
    offer(ALBUM, SONG, ALBUM.merge('collectionId' => 21, 'collectionName' => 'Other'),
          SONG.merge('trackId' => 11, 'collectionId' => 21))
    paths = ['Blue_/01 Sky_ Blue.m4p', 'Blue_/02 Sky_ Blue.m4p']
    song(paths.fetch(0))
    song(paths.fetch(1), 'cnID' => [11].pack('N'), 'plID' => [21].pack('Q>'))

    assert_equal paths, localiser(*paths).names.keys
  end

  def test_missing_songs
    offer(ALBUM, SONG.merge('collectionId' => 99))
    library('01 Mine.m4a')
    song('02 Sky_ Blue.m4p')
    localiser = localiser('01 Mine.m4a', '02 Sky_ Blue.m4p')

    assert_equal [1, ['02 Sky_ Blue.m4p']], [localiser.total, localiser.missing]
    assert_empty localiser.names
  end

  private

  # @rbs *paths: String
  # @rbs return: SpreenTracks::Localiser
  def localiser(*paths)
    SpreenTracks::Localiser.new(paths:, store: SpreenTracks::Store.new('ja_JP'))
  end
end
