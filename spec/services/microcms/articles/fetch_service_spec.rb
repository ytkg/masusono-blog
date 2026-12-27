require "rails_helper"

RSpec.describe Microcms::Articles::FetchService do
  describe ".call" do
    subject(:result) { described_class.call }

    let(:endpoint) { described_class::ENDPOINT }
    let(:query) { { "limit" => "100", "offset" => "0", "orders" => "-publishedAt" } }
    let(:contents) do
      [
        {
          id: "first",
          publishedAt: "2025-10-05T00:00:00.000Z",
          title: "first title",
          content: "<p>first body</p>",
          author: { name: "増田太郎" }
        }
      ]
    end

    before do
      stub_microcms_get(endpoint:, query:, contents:)
    end

    it "公開記事一覧を取得して返す" do
      expect(result).to eq(contents)
    end
  end
end
