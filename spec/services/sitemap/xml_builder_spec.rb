require "rails_helper"

RSpec.describe Sitemap::XmlBuilder do
  describe ".call" do
    subject(:result) { described_class.call(entries) }

    let(:entries) do
      [
        {
          loc: "https://masusono.com/articles/hello-world",
          lastmod: "2025-10-05T12:34:56+09:00",
          changefreq: "monthly",
          priority: 0.6
        },
        {
          loc: "https://masusono.com/articles/broken-date",
          lastmod: "invalid-date",
          changefreq: "monthly",
          priority: 0.6
        }
      ]
    end

    it "XMLを生成し、妥当な日付のみlastmodを含める" do
      expect(result).to include('<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">')
      expect(result).to include("<loc>https://masusono.com/articles/hello-world</loc>")
      expect(result).to include("<lastmod>2025-10-05T03:34:56Z</lastmod>")

      broken_date_block = result[/<loc>https:\/\/masusono.com\/articles\/broken-date<\/loc>.*?<\/url>/m]
      expect(broken_date_block).not_to be_nil
      expect(broken_date_block).not_to include("<lastmod>")
    end
  end

  describe ".callの日付の境界値" do
    subject(:result) { described_class.call(entries) }

    let(:entries) { [ { loc: "https://example.com/articles/date", lastmod: date } ] }

    [
      [ "nil", nil ],
      [ "空文字", "" ],
      [ "空白文字", "   " ],
      [ "年を欠く日付", "Feb 30" ],
      [ "日だけの文字列", "12" ],
      [ "時刻だけの文字列", "12:34:56" ],
      [ "不正な日付文字列", "2026-13-01T00:00:00Z" ],
      [ "存在しない閏日", "2026-02-29T12:00:00Z" ],
      [ "存在しない月末", "2026-04-31T12:00:00Z" ],
      [ "数値", 123 ],
      [ "真偽値", false ],
      [ "配列", [] ],
      [ "ハッシュ", {} ]
    ].each do |label, value|
      context "日付が#{label}の場合" do
        let(:date) { value }

        it "項目を残し、lastmodを省略する" do
          expect(result).to include("https://example.com/articles/date")
          expect(result).not_to include("<lastmod>")
        end
      end
    end

    [
      [ "正のオフセットで前年になる日時", "2026-01-01T00:30:00+09:00", "2025-12-31T15:30:00Z" ],
      [ "負のオフセットで翌年になる日時", "2025-12-31T23:30:00-05:00", "2026-01-01T04:30:00Z" ],
      [ "UTCのうるう日と小数秒を含む日時", "2024-02-29T12:34:56.789Z", "2024-02-29T12:34:56Z" ]
    ].each do |label, value, expected|
      context "#{label}の場合" do
        let(:date) { value }

        it "UTCへ変換してlastmodを出力する" do
          expect(result).to include("<lastmod>#{expected}</lastmod>")
        end
      end
    end
  end
  it "禁止制御文字を含んでも有効なサイトマップを生成する" do
    xml = described_class.call([ { loc: "https://example.test/a\u0001&b" } ])
    document = Nokogiri::XML(xml) { |config| config.strict.nonet }
    expect(document.at_xpath("//*[local-name()='loc']").text).to eq("https://example.test/a&b")
  end
end
