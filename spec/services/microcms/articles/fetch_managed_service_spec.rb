require "rails_helper"

RSpec.describe Microcms::Articles::FetchManagedService do
  describe ".call" do
    subject(:result) { described_class.call(query:, status:, page:, api_key: "test-key", connection:) }

    let(:connection) { instance_double(Faraday::Connection) }
    let(:query) { "下書き" }
    let(:status) { "all" }
    let(:page) { 1 }

    it "下書き側のタイトルで全件を検索し、更新日時の降順で返す" do
      management = instance_double(Faraday::Response, success?: true, body: {
        contents: [
          { id: "published", status: [ "PUBLISH" ], updatedAt: "2026-01-01T00:00:00Z" },
          { id: "draft", status: [ "PUBLISH_AND_DRAFT" ], updatedAt: "2026-02-01T00:00:00Z" }
        ], totalCount: 2, limit: 100, offset: 0
      }.to_json)
      content = instance_double(Faraday::Response, success?: true, body: {
        contents: [ { id: "published", title: "公開タイトル" }, { id: "draft", title: "下書きの新タイトル" } ], totalCount: 2, limit: 100, offset: 0
      }.to_json)
      allow(connection).to receive(:get).and_return(content, management)

      expect(result).to include(
        articles: [ { id: "draft", title: "下書きの新タイトル", status: "PUBLISH_AND_DRAFT", updated_at: "2026-02-01T00:00:00Z" } ],
        total_count: 1,
        has_more: false
      )
      expect(connection).to have_received(:get).with(described_class::CONTENT_ENDPOINT, { limit: 100, offset: 0, fields: "id,title" })
      expect(connection).to have_received(:get).with(described_class::MANAGEMENT_ENDPOINT, { limit: 100, offset: 0 })
    end

    it "状態の絞り込みと20件ごとのページングを全件に適用する" do
      management = (1..21).map do |number|
        { id: "article-#{number}", status: [ "DRAFT" ], updatedAt: format("2026-01-%02dT00:00:00Z", number) }
      end
      content = (1..21).map { |number| { id: "article-#{number}", title: "記事#{number}" } }
      allow(connection).to receive(:get).and_return(
        instance_double(Faraday::Response, success?: true, body: { contents: content, totalCount: 21, limit: 100, offset: 0 }.to_json),
        instance_double(Faraday::Response, success?: true, body: { contents: management, totalCount: 21, limit: 100, offset: 0 }.to_json)
      )

      page = described_class.call(query: "", status: "draft", page: 2, api_key: "test-key", connection:)

      expect(page).to include(total_count: 21, has_more: false, page: 2)
      expect(page[:articles]).to eq([ { id: "article-1", title: "記事1", status: "DRAFT", updated_at: "2026-01-01T00:00:00Z" } ])
    end

    it "不正な状態を拒否する" do
      expect { described_class.call(query: "", status: "unknown", page: 1, api_key: "test-key", connection:) }.to raise_error(ArgumentError)
    end

    context "実際のHTTPクライアントで取得する場合" do
      subject(:result) { described_class.call(query: "", status: "all", page: 1, api_key: "test-key") }

      before do
        stub_request(:get, described_class::MANAGEMENT_ENDPOINT)
          .with(query: { limit: 100, offset: 0 }, headers: { "X-MICROCMS-API-KEY" => "test-key", "Accept" => "application/json" })
          .to_return(body: { contents: [ { id: "one", status: [ "PUBLISH" ] }, { id: "two", status: [ "DRAFT" ] } ] }.to_json)
      end

      it "複数ページの記事を認証ヘッダー付きで取得する" do
        [ [ 0, "one" ], [ 100, "two" ] ].each do |offset, id|
          stub_request(:get, described_class::CONTENT_ENDPOINT)
            .with(query: { limit: 100, offset:, fields: "id,title" }, headers: { "X-MICROCMS-API-KEY" => "test-key", "Accept" => "application/json" })
            .to_return(body: { contents: [ { id:, title: id } ], totalCount: 101, limit: 100 }.to_json)
        end

        expect(result[:articles].pluck(:id)).to contain_exactly("one", "two")
        expect(result[:total_count]).to eq(2)
      end

      it "不正なJSON応答を原因付きの取得エラーにする" do
        stub_request(:get, described_class::CONTENT_ENDPOINT)
          .with(query: { limit: 100, offset: 0, fields: "id,title" }).to_return(body: "invalid")

        expect { result }.to raise_error(described_class::FetchError) { |error|
          expect(error.cause).to be_a(JSON::ParserError)
        }
      end
    end
    [ 0, -1, 10_001, "invalid" ].each do |page|
      it "不正なページ#{page.inspect}では外部取得を開始しない" do
        expect(connection).not_to receive(:get)
        expect { described_class.call(query: "", status: "all", page:, api_key: "test-key", connection:) }
          .to raise_error(ArgumentError, "Invalid page")
      end
    end

    context "上流の応答が失敗している場合" do
      before { allow(connection).to receive(:get).and_return(instance_double(Faraday::Response, success?: false)) }

      it "空の一覧にせず取得エラーを返す" do
        expect { result }.to raise_error(described_class::FetchError, "microCMS articles request failed")
      end
    end

    context "上流のcontentsが配列でない場合" do
      before { allow(connection).to receive(:get).and_return(instance_double(Faraday::Response, success?: true, body: { contents: {} }.to_json)) }

      it "不正な応答として拒否する" do
        expect { result }.to raise_error(described_class::FetchError, "microCMS articles response is invalid")
      end
    end

    it "対応する本文がない管理レコードと未知の状態を一覧に含めない" do
      allow(connection).to receive(:get).and_return(
        instance_double(Faraday::Response, success?: true, body: { contents: [ { id: "known", title: "記事" } ] }.to_json),
        instance_double(Faraday::Response, success?: true, body: { contents: [ { id: "missing", status: [ "PUBLISH" ] }, { id: "known", status: [ "UNKNOWN" ] } ] }.to_json)
      )
      expect(result).to include(articles: [], total_count: 0, has_more: false)
    end
  end
end
