require "rails_helper"

RSpec.describe "Public articles pagination", type: :request do
  let(:endpoint) { Microcms::Articles::FetchService::ENDPOINT }
  let(:articles) { Array.new(10) { |i| { id: "article-#{i}", title: "記事#{i}", content: "<p>本文</p>" } } }

  before do
    stub_microcms_get(endpoint:, query: { limit: "10", offset: "0", orders: "-publishedAt" },
                      contents: articles, total_count: 128, limit: 10)
  end

  describe "ホーム" do
    let(:edition) { Rails.application.config_for(:editorial_home).fetch(:editions).find { |row| row[:week_start] == "2026-12-28" } }
    let(:editorial_ids) { edition.fetch(:article_ids) }
    let(:editorial_query) { { ids: editorial_ids.join(","), limit: "100", offset: "0", orders: "-publishedAt" } }

    include ActiveSupport::Testing::TimeHelpers

    around do |example|
      travel_to(Time.zone.local(2026, 12, 28)) { example.run }
    end

    before do
      stub_microcms_get(endpoint:, query: { limit: "3", offset: "0", orders: "-publishedAt" },
                        contents: articles.first(3), total_count: 128, limit: 3)
    end

    it "初回のpropsに新着3件と設定順のよりぬきを含める" do
      picked = editorial_ids.reverse.map { |id| { id:, title: "よりぬきの記事", content: "<p>本文</p>" } }
      stub_microcms_get(endpoint:, query: editorial_query, contents: picked)

      get "/", headers: { "ACCEPT" => "text/html" }

      expect(response).to have_http_status(:ok)
      expect(inertia.props.fetch("articles").pluck("id")).to eq(articles.first(3).pluck(:id))
      expect(inertia.props.dig("editorial", "theme")).to eq(edition.fetch(:theme))
      expect(inertia.props.dig("editorial", "articles").pluck("id")).to eq(editorial_ids)
      expect(inertia.props).not_to have_key("pagination")
      editorial = inertia.props.fetch("editorial")

      get "/api/app/editorial_articles"

      expect(response).to have_http_status(:ok)
      expect(response.parsed_body).to eq(editorial)
    end

    it "よりぬきの取得に失敗しても新着を表示できる" do
      stub_request(:get, endpoint).with(query: editorial_query).to_raise(Faraday::TimeoutError)

      get "/", headers: { "ACCEPT" => "text/html" }

      expect(response).to have_http_status(:ok)
      expect(inertia.props.fetch("articles").pluck("id")).to eq(articles.first(3).pluck(:id))
      expect(inertia.props.fetch("editorial")).to be_nil
    end
  end

  it "記事一覧では最初の10記事だけを取得し、次の位置を返す" do
    get "/articles", headers: { "ACCEPT" => "text/html" }

    expect(response).to have_http_status(:ok)
    expect(inertia).to render_component("articles")
    expect(inertia.props["articles"].size).to eq(10)
    expect(inertia.props["pagination"]).to eq("nextOffset" => 10)
    expect(inertia.props.dig("articles", 0, "content")).to eq("<p>本文</p>")
    expect(a_request(:get, endpoint).with(query: hash_including("offset" => "0"))).to have_been_made.once
  end

  it "検索は引き続き全件取得する" do
    all_articles = articles + [ { id: "beyond-home", content: "<p>11番目</p>" } ]
    stub_microcms_get(endpoint:, query: { limit: "100", offset: "0", orders: "-publishedAt" },
                      contents: all_articles, total_count: 11)
    get "/search", headers: { "ACCEPT" => "text/html" }

    expect(response).to have_http_status(:ok)
    expect(inertia.props["articles"].size).to eq(11)
    expect(a_request(:get, endpoint).with(query: hash_including("limit" => "100"))).to have_been_made.once
  end
end
