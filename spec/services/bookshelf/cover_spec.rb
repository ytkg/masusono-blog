require "rails_helper"

RSpec.describe Bookshelf::Cover do
  describe ".call" do
    subject(:result) { described_class.call("9784101010014") }

    let(:info) { { industryIdentifiers: [ { type: "ISBN_13", identifier: "9784101010014" } ], imageLinks: { thumbnail: "http://books.google.com/cover?id=test" }, infoLink: "https://books.google.com/books?id=test" } }
    let(:response_body) { { items: items }.to_json }
    let(:items) { [ { volumeInfo: info, saleInfo: { isEbook: false } } ] }

    before do
      allow(Rails.application.credentials).to receive(:dig).with(:google_books, :api_key).and_return("private-key")
      allow(Rails.application.credentials).to receive(:dig).with(:google_books, :removal_contact_url).and_return("https://example.com/contact")
      stub_request(:get, described_class::ENDPOINT).with(query: { q: "isbn:9784101010014", key: "private-key", maxResults: 10 }).to_return(body: response_body)
    end

    it "一致した版の書影と出典URLだけを返しAPIキーは公開しない" do
      expect(result).to eq(imageUrl: "https://books.google.com/cover?id=test", googleBooksUrl: "https://books.google.com/books?id=test", removalContactUrl: "https://example.com/contact")
    end

    context "ISBN-10識別子の場合" do
      let(:info) { super().merge(industryIdentifiers: [ { type: "ISBN_10", identifier: "4101010013" } ]) }

      it "検証済みの同一ISBNを書影取得対象とする" do
        expect(result[:googleBooksUrl]).to eq("https://books.google.com/books?id=test")
      end
    end

    context "異なる版の場合" do
      let(:info) { super().merge(industryIdentifiers: [ { type: "ISBN_13", identifier: "9780804429573" } ]) }
      it "別の版の書影を返さない" do
        is_expected.to be_nil
      end
    end

    context "電子書籍の場合" do
      let(:items) { [ { volumeInfo: info, saleInfo: { isEbook: true } } ] }
      it "電子書籍の書影を返さない" do
        is_expected.to be_nil
      end
    end

    context "画像がない場合" do
      let(:info) { super().except(:imageLinks) }
      it "書影を返さない" do
        is_expected.to be_nil
      end
    end

    it "レート制限を通知して起動中の追加書影取得を停止できるようにする" do
      stub_request(:get, described_class::ENDPOINT).with(query: { q: "isbn:9784101010014", key: "private-key", maxResults: 10 }).to_return(status: 429)
      expect { result }.to raise_error(described_class::RateLimited)
    end

    it "書影取得の失敗を公開しない" do
      stub_request(:get, described_class::ENDPOINT).with(query: { q: "isbn:9784101010014", key: "private-key", maxResults: 10 }).to_raise(Faraday::TimeoutError)
      expect(result).to be_nil
    end

    it "権利者の連絡先がない場合はGoogleへ問い合わせない" do
      allow(Rails.application.credentials).to receive(:dig).with(:google_books, :removal_contact_url).and_return(nil)
      expect(result).to be_nil
      expect(a_request(:get, described_class::ENDPOINT).with(query: hash_including({}))).not_to have_been_made
    end
    [ "https://books.google.com.evil/cover", "https://user:password@books.google.com/cover", "javascript:alert(1)", "https://books.google.com/%ZZ" ].each do |url|
      context "画像URLが不正な#{url.inspect}の場合" do
        let(:info) { super().merge(imageLinks: { thumbnail: url }) }
        it "不正な画像URLの書影を返さない" do
          is_expected.to be_nil
        end
      end
    end

    context "書籍ページが許可外ホストの場合" do
      let(:info) { super().merge(infoLink: "https://example.com/books") }
      it "許可外ホストの書籍ページから書影を返さない" do
        is_expected.to be_nil
      end
    end

    it "APIキーが未設定なら問い合わせない" do
      allow(Rails.application.credentials).to receive(:dig).with(:google_books, :api_key).and_return(nil)
      expect(result).to be_nil
      expect(a_request(:get, described_class::ENDPOINT)).not_to have_been_made
    end

    context "JSONの解析に失敗した場合" do
      let(:response_body) { "invalid json" }
      it "解析不能な応答から書影を返さない" do
        is_expected.to be_nil
      end
    end
  end
end
