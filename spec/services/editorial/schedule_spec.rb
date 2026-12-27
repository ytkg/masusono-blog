require "rails_helper"

RSpec.describe Editorial::Schedule do
  include ActiveSupport::Testing::TimeHelpers

  {
    "2026-12-11 23:59" => nil,
    "2026-12-12 00:00" => "味玉、いる？",
    "2026-12-13 23:59" => "味玉、いる？",
    "2026-12-14 00:00" => "図書カード",
    "2026-12-27 23:59" => "年の瀬の一杯",
    "2026-12-28 00:00" => "大人になってみたら",
    "2027-01-01 00:00" => "大人になってみたら",
    "2027-12-26 23:59" => "年の瀬、ひと息",
    "2027-12-27 00:00" => nil
  }.each do |local_time, theme|
    it "日本時間の#{local_time}に該当する掲載枠を選ぶ" do
      travel_to(Time.zone.parse(local_time)) do
        expect(described_class.call&.fetch(:theme)).to eq(theme)
      end
    end
  end

  it "2026年の先行3枠と2027年の52枠を表の週順に保持する" do
    editions = Rails.application.config_for(:editorial_home).fetch(:editions)
    expected_weeks = (Date.new(2026, 12, 7)..Date.new(2027, 12, 20)).step(7).map(&:iso8601)

    expect(editions.pluck(:week_start)).to eq(expected_weeks)
    expect(editions.pluck(:published_on)).to eq([ "2026-12-12", *expected_weeks.drop(1) ])
  end

  describe "掲載枠の検証" do
    let(:edition) do
      {
        week_start: "2026-12-28",
        published_on: "2026-12-28",
        theme: "テーマ",
        introduction: "紹介文",
        article_ids: [ "first", "second" ]
      }
    end

    {
      "月曜以外の週開始日" => { week_start: "2026-12-27" },
      "週より前の掲載開始日" => { published_on: "2026-12-27" },
      "翌週以降の掲載開始日" => { published_on: "2027-01-04" },
      "空のテーマ名" => { theme: "" },
      "空の説明" => { introduction: " " },
      "記事が1件の枠" => { article_ids: [ "first" ] },
      "同じ記事を含む枠" => { article_ids: [ "first", "second", "first" ] }
    }.each do |description, changes|
      it "#{description}を拒否する" do
        expect { described_class.call(editions: [ edition.merge(changes) ]) }.to raise_error(ArgumentError)
      end
    end

    {
      "スラッシュ区切りの週開始日" => { week_start: "2026/12/28" },
      "ゼロ埋めされていない掲載開始日" => { published_on: "2027-1-01" },
      "文字列ではない週開始日" => { week_start: Date.new(2026, 12, 28) },
      "日時を含む掲載開始日" => { published_on: "2026-12-28T00:00:00+09:00" }
    }.each do |description, changes|
      it "#{description}を拒否する" do
        expect { described_class.call(editions: [ edition.merge(changes) ]) }
          .to raise_error(ArgumentError, "Editorial dates must use YYYY-MM-DD")
      end
    end

    it "形式だけ正しくても存在しない日付を拒否する" do
      expect { described_class.call(editions: [ edition.merge(published_on: "2027-02-30") ]) }
        .to raise_error(Date::Error)
    end

    it "掲載開始日が異なっていても期間の重なる枠を拒否する" do
      expect do
        described_class.call(editions: [ edition.merge(published_on: "2027-01-01"), edition ])
      end.to raise_error(ArgumentError, /overlap/)
    end
  end
end
