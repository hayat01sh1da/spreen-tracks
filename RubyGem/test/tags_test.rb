# frozen_string_literal: true
# rbs_inline: enabled

require_relative 'library_helper'
require_relative '../lib/spreen_tracks/tags'

class TagsTest < Minitest::Test
  include LibraryHelper

  def test_download
    song('a.m4p')
    tags = SpreenTracks::Tags.read('a.m4p')

    assert_equal [10, 20, 'Sky: Blue', 'Blue.', 'Spitz'],
                 [tags&.track_id, tags&.album_id, tags&.title, tags&.album, tags&.artist]
  end

  def test_artist_without_album_artist
    song('a.m4p', 'aART' => '')

    assert_equal 'Spitz feat. X', SpreenTracks::Tags.read('a.m4p')&.artist
  end

  def test_name_that_is_not_utf8
    song('a.m4p', "\xA9nam".b => "\xFF".b)

    assert_equal '', SpreenTracks::Tags.read('a.m4p')&.title
  end

  def test_other_files
    library('text.m4a')
    File.write('empty.m4a', '')
    song('no-song.m4a', 'cnID' => '')
    song('no-album.m4a', 'plID' => '')

    ['text.m4a', 'empty.m4a', 'no-song.m4a', 'no-album.m4a'].each do |path|
      assert_nil SpreenTracks::Tags.read(path), path
    end
  end
end
