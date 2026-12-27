require "rails_helper"

RSpec.describe "Editorial articles", type: :request do
  let(:endpoint) { Microcms::Articles::FetchService::ENDPOINT }
  let(:edition) { Rails.application.config_for(:editorial_home).fetch(:editions).find { |row| row[:week_start] == "2026-12-28" } }
  let(:ids) { edition.fetch(:article_ids) }
  let(:request_time) { Time.zone.local(2026, 12, 28) }
  let(:query) { { ids: ids.join(","), limit: "100", offset: "0", orders: "-publishedAt" } }

  include ActiveSupport::Testing::TimeHelpers

  around do |example|
    travel_to(request_time) { example.run }
  end

  it "特集のテーマ・紹介文と、設定順の記事を返す" do
    articles = ids.map { |id| { id:, content: "<p>記事の本文</p>" } }
    stub_microcms_get(endpoint:, query:, contents: articles.reverse)

    get "/api/app/editorial_articles"

    expect(response).to have_http_status(:ok)
    expect(response.parsed_body).to include("theme" => edition.fetch(:theme), "introduction" => edition.fetch(:introduction))
    expect(response.parsed_body.fetch("articles").pluck("id")).to eq(ids)
    expect(response.parsed_body.fetch("articles").first.fetch("content")).to eq("<p>記事の本文</p>")
    expect(response.headers["Cache-Control"]).to include("no-store")
  end

  it "見つからない記事を省略する" do
    stub_microcms_get(endpoint:, query:, contents: [ { id: ids.last } ])

    get "/api/app/editorial_articles"

    expect(response).to have_http_status(:ok)
    expect(response.parsed_body.fetch("articles").pluck("id")).to eq([ ids.last ])
  end

  it "対象の記事が見つからなければ空配列を返す" do
    stub_microcms_get(endpoint:, query:, contents: [])

    get "/api/app/editorial_articles"

    expect(response).to have_http_status(:ok)
    expect(response.parsed_body.fetch("articles")).to eq([])
  end

  context "掲載枠がない場合" do
    let(:request_time) { Time.zone.local(2026, 12, 11, 23, 59) }

    it "microCMSに問い合わせず空の特集を返す" do
      get "/api/app/editorial_articles"

      expect(response).to have_http_status(:ok)
      expect(response.parsed_body).to eq("theme" => "", "introduction" => "", "articles" => [])
    end
  end

  it "上流のタイムアウトを共通エラーで返す" do
    stub_microcms_api_key
    stub_request(:get, endpoint).with(query:).to_raise(Faraday::TimeoutError)

    get "/api/app/editorial_articles"

    expect(response).to have_http_status(:gateway_timeout)
    expect(response.parsed_body.dig("error", "code")).to eq("upstream_timeout")
    expect(response.parsed_body.dig("error", "request_id")).to be_present
    expect(response.headers["Cache-Control"]).to include("no-store")
  end
end
