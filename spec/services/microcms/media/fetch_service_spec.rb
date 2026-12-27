require "rails_helper"

RSpec.describe Microcms::Media::FetchService do
  describe ".call" do
    subject(:result) { described_class.call(query: "cat", page: 2, api_key: "test-key", connection:) }

    let(:connection) { instance_double(Faraday::Connection) }

    it "v2 APIのページをたどって指定ページを返す" do
      first = instance_double(Faraday::Response, success?: true, body: { media: [ { id: "first" } ], totalCount: 21, token: "next" }.to_json)
      second = instance_double(Faraday::Response, success?: true, body: { media: [ { id: "second", url: "https://example.com/cat.png", width: 100, height: 80 } ], totalCount: 21, token: "end" }.to_json)
      allow(connection).to receive(:get).and_return(first, second)

      expect(result[:media]).to eq([ { "id" => "second", "url" => "https://example.com/cat.png", "width" => 100, "height" => 80 } ])
      expect(result[:has_more]).to be(false)
      expect(connection).to have_received(:get).with("api/v2/media", { limit: 20, fileName: "cat" })
      expect(connection).to have_received(:get).with("api/v2/media", { token: "next" })
    end

    it "追加読み込みで前回のtokenを直接使う" do
      response = instance_double(Faraday::Response, success?: true, body: { media: [ { id: "second" } ], totalCount: 41, token: "next" }.to_json)
      allow(connection).to receive(:get).with("api/v2/media", { token: "cursor" }).and_return(response)

      page = described_class.call(query: "cat", page: 2, cursor: "cursor", api_key: "test-key", connection:)

      expect(page[:media]).to eq([ { "id" => "second" } ])
      expect(page[:next_token]).to eq("next")
      expect(page[:has_more]).to be(true)
    end

    it "期限切れtokenは最初からたどり直す" do
      expired = instance_double(Faraday::Response, success?: false, status: 400)
      first = instance_double(Faraday::Response, success?: true, body: { media: [], totalCount: 21, token: "fresh" }.to_json)
      second = instance_double(Faraday::Response, success?: true, body: { media: [ { id: "second" } ], totalCount: 21, token: "end" }.to_json)
      allow(connection).to receive(:get).and_return(expired, first, second)

      page = described_class.call(query: "cat", page: 2, cursor: "expired", api_key: "test-key", connection:)

      expect(page[:media]).to eq([ { "id" => "second" } ])
      expect(connection).to have_received(:get).exactly(3).times
    end

    it "異常なページ番号を拒否する" do
      expect { described_class.call(query: "", page: "9999", api_key: "test-key", connection:) }.to raise_error(ArgumentError)
    end

    it "目的ページに到達する前にtokenが尽きたら空ページを返す" do
      response = instance_double(Faraday::Response, success?: true, body: { media: [ { id: "first" } ], totalCount: 1 }.to_json)
      allow(connection).to receive(:get).and_return(response)

      expect(result).to eq(media: [], total_count: 1, has_more: false, next_token: nil, page: 2, query: "cat")
    end

    it "カーソルの400以外の失敗は再取得せずエラーにする" do
      allow(connection).to receive(:get).and_return(instance_double(Faraday::Response, success?: false, status: 503))

      expect do
        described_class.call(query: "cat", page: 2, cursor: "cursor", api_key: "test-key", connection:)
      end.to raise_error(described_class::FetchError, "microCMS media request failed")
    end

    context "実際のHTTPクライアントで取得する場合" do
      it "認証ヘッダーを付けて最初のページを取得する" do
        stub_request(:get, "#{described_class::BASE_URL}api/v2/media")
          .with(query: { limit: 20 }, headers: { "X-MICROCMS-API-KEY" => "test-key" })
          .to_return(body: { media: [ { id: "one" } ], totalCount: 1 }.to_json)

        page = described_class.call(query: "", page: 1, api_key: "test-key")

        expect(page[:media]).to eq([ { "id" => "one" } ])
      end

      it "不正なJSON応答を取得エラーにする" do
        stub_request(:get, "#{described_class::BASE_URL}api/v2/media")
          .with(query: { limit: 20 }).to_return(body: "invalid")

        expect { described_class.call(query: "", page: 1, api_key: "test-key") }
          .to raise_error(described_class::FetchError, "microCMS media request failed")
      end
    end
  end
end
