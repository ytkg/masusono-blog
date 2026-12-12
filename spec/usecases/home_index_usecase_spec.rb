require "rails_helper"

RSpec.describe HomeIndexUsecase do
  subject(:props) { described_class.call.fetch(:props) }

  let(:latest) { (1..3).map { |n| { id: "latest-#{n}", title: "新着#{n}" } } }
  let(:first_pick) { { id: "first-pick", title: "先のよりぬき" } }
  let(:second_pick) { { id: "second-pick", title: "後のよりぬき" } }

  before do
    allow(Rails.application).to receive(:config_for).with(:editorial_home).and_return(
      { theme: "特集", introduction: "紹介", article_ids: [ "first-pick", "missing", "second-pick" ] }
    )
    allow(Article).to receive(:find_many).with([ "first-pick", "missing", "second-pick" ]).and_return([ second_pick, first_pick ])
    allow(Article).to receive(:page).with(limit: 3, offset: 0).and_return(contents: latest)
  end

  it "新着とよりぬきを分け、存在するよりぬき記事だけを指定順に並べる" do
    expect(props.fetch(:articles).pluck(:id)).to eq(latest.pluck(:id))
    expect(props.dig(:editorial, :theme)).to eq("特集")
    expect(props.dig(:editorial, :articles).pluck(:id)).to eq([ "first-pick", "second-pick" ])
  end

  it "よりぬきの取得に失敗しても新着を返す" do
    allow(Article).to receive(:find_many).and_raise(Faraday::TimeoutError)

    expect(props.fetch(:articles).pluck(:id)).to eq(latest.pluck(:id))
    expect(props.dig(:editorial, :articles)).to be_empty
  end
end
