require "rails_helper"

RSpec.describe HomeIndexUsecase do
  subject(:props) { described_class.call.fetch(:props) }

  let(:latest) { (1..3).map { |n| { id: "latest-#{n}", title: "新着#{n}" } } }
  let(:anniversary) { { id: "last-year", title: "去年の記事", content: "<p>去年の本文</p>", tags: "日常" } }

  before do
    allow(Article).to receive(:page).with(limit: 3, offset: 0).and_return(contents: latest)
    allow(YearAgoArticlesBuilder).to receive(:latest_for).and_return(anniversary)
  end

  it "新着3件と、こよみの前年記事を返す" do
    expect(props.fetch(:articles).pluck(:id)).to eq(latest.pluck(:id))
    expect(props.fetch(:calendarArticle)).to include(anniversary)
  end

  it "前年の記事がないときも新着3件を返す" do
    allow(YearAgoArticlesBuilder).to receive(:latest_for).and_return(nil)

    expect(props.fetch(:articles).pluck(:id)).to eq(latest.pluck(:id))
    expect(props.fetch(:calendarArticle)).to be_nil
  end
end
