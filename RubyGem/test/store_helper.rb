# frozen_string_literal: true
# rbs_inline: enabled

require 'json'
require_relative 'library_helper'
require_relative '../lib/spreen_tracks/store'

# Answers lookups in place of the iTunes Store, so that no test uses the network.
# @rbs module-self Minitest::Test
module StoreHelper
  include LibraryHelper

  ALBUM = { 'wrapperType' => 'collection', 'collectionId' => 20, 'collectionName' => "\u9752 / \u7A7A...",
            'artistName' => "\u30B9\u30D4\u30C3\u30C4" }.freeze #: Hash[String, untyped]
  SONG  = { 'wrapperType' => 'track', 'trackId' => 10, 'collectionId' => 20,
            'trackName' => "\u7A7A\uFF5E?" }.freeze #: Hash[String, untyped]

  # @rbs return: void
  def setup
    super
    @get  = SpreenTracks::Store.method(:get) #: Method
    @urls = [] #: Array[String]
    offer(ALBUM, SONG)
  end

  # @rbs return: void
  def teardown
    replace_get(@get)
    super
  end

  private

  # @rbs *records: Hash[String, untyped]
  # @rbs return: void
  def offer(*records)
    answer(JSON.generate('results' => records))
  end

  # @rbs body: String
  # @rbs return: void
  def answer(body)
    urls = @urls
    replace_get(lambda do |url|
      urls << url
      body
    end)
  end

  # @rbs get: Method | Proc
  # @rbs return: void
  def replace_get(get)
    SpreenTracks::Store.singleton_class.remove_method(:get)
    SpreenTracks::Store.define_singleton_method(:get, get)
  end
end
