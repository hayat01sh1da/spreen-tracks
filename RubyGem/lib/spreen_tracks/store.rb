# frozen_string_literal: true
# rbs_inline: enabled

require 'json'
require 'net/http'
require 'openssl'
require 'uri'
require_relative 'errors'

module SpreenTracks
  # The iTunes Store of one country, which knows songs and albums by their
  # catalogue IDs. Nothing but the IDs and the locale is sent to it.
  class Store
    URL    = 'https://itunes.apple.com/lookup' #: String
    LOCALE = /\A([A-Za-z]{2})_([A-Za-z]{2})\z/ #: Regexp
    BATCH  = 150 #: Integer

    # @rbs url: String
    # @rbs return: String
    def self.get(url)
      response = Net::HTTP.get_response(URI(url))
      raise StoreError, "iTunes Store lookup failed: HTTP #{response.code}" unless response.is_a?(Net::HTTPOK)

      response.body.to_s
    rescue SocketError, SystemCallError, IOError, Timeout::Error, OpenSSL::SSL::SSLError => e
      raise StoreError, "iTunes Store lookup failed: #{e.message}"
    end

    # @rbs locale: String
    # @rbs return: void
    def initialize(locale)
      language, country = LOCALE.match(locale)&.captures
      unless language && country
        raise InvalidLocaleError, "`#{locale}` is invalid locale. " \
                                  'Provide a language and a country, such as `ja_JP`.'
      end

      @query = "country=#{country.downcase}&lang=#{locale.downcase}"
    end

    # Returns the songs and albums the store offers, by their IDs.
    # @rbs ids: Array[Integer]
    # @rbs return: Hash[Integer, Hash[String, untyped]]
    def lookup(ids)
      ids.uniq.each_slice(BATCH).flat_map { |batch| fetch(batch) }.to_h do |record|
        [record['trackId'] || record['collectionId'], record]
      end
    end

    private

    attr_reader :query #: String

    # @rbs ids: Array[Integer]
    # @rbs return: Array[Hash[String, untyped]]
    def fetch(ids)
      JSON.parse(self.class.get("#{URL}?id=#{ids.join(',')}&#{query}")).fetch('results')
    rescue JSON::ParserError, KeyError
      raise StoreError, 'iTunes Store lookup failed: the answer is not readable'
    end
  end
end
