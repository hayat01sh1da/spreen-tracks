# frozen_string_literal: true
# rbs_inline: enabled

require_relative 'store_helper'

class StoreTest < Minitest::Test
  include StoreHelper

  def test_lookup
    assert_equal({ 20 => ALBUM, 10 => SONG }, SpreenTracks::Store.new('ja_JP').lookup([10, 20, 30]))
    assert_equal ['https://itunes.apple.com/lookup?id=10,20,30&country=jp&lang=ja_jp'], @urls
  end

  def test_batches
    SpreenTracks::Store.new('en_US').lookup([*1..200, 1])

    assert_equal([150, 50], @urls.map { |url| url[/id=([\d,]+)/, 1].to_s.split(',').length })
  end

  def test_nothing_to_look_up
    assert_empty SpreenTracks::Store.new('ja_JP').lookup([])
    assert_empty @urls
  end

  def test_invalid_locale
    ['ja', 'ja-JP', 'ja_JP&x', "ja_JP\n", ''].each do |locale|
      assert_raises(SpreenTracks::InvalidLocaleError, locale) { SpreenTracks::Store.new(locale) }
    end
  end

  def test_unreadable_answer
    ['<html>', '{}'].each do |body|
      answer(body)
      assert_raises(SpreenTracks::StoreError, body) { SpreenTracks::Store.new('ja_JP').lookup([10]) }
    end
  end
end
