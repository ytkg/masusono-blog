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

  it "追加ページを取得し、最後のページで次の位置をnullにする" do
    stub_microcms_get(endpoint:, query: { limit: "10", offset: "10", orders: "-publishedAt" },
                      contents: [ { id: "last", content: "<p>末尾</p>" } ], total_count: 11, limit: 10, offset: 10)

    get "/api/app/articles", params: { offset: 10 }

    expect(response).to have_http_status(:ok)
    expect(response.parsed_body.dig("articles", 0, "id")).to eq("last")
    expect(response.parsed_body["pagination"]).to eq("nextOffset" => nil)
    expect(response.headers["Cache-Control"]).to include("no-store")
  end

  it "APIのoffsetを省略すると最初のページを返す" do
    get "/api/app/articles"

    expect(response).to have_http_status(:ok)
    expect(response.parsed_body["articles"].size).to eq(10)
    expect(response.parsed_body["pagination"]).to eq("nextOffset" => 10)
  end

  it "10件ちょうどの最終ページで追加読み込みを終了する" do
    stub_microcms_get(endpoint:, query: { limit: "10", offset: "10", orders: "-publishedAt" },
                      contents: articles, total_count: 20, limit: 10, offset: 10)

    get "/api/app/articles", params: { offset: 10 }

    expect(response).to have_http_status(:ok)
    expect(response.parsed_body.fetch("articles").pluck("id")).to eq(articles.pluck(:id))
    expect(response.parsed_body["pagination"]).to eq("nextOffset" => nil)
  end

  it "10件未満でも続きがあれば実際に取得した件数だけ次の位置を進める" do
    stub_microcms_get(endpoint:, query: { limit: "10", offset: "10", orders: "-publishedAt" },
                      contents: articles.first(2), total_count: 20, limit: 10, offset: 10)

    get "/api/app/articles", params: { offset: 10 }

    expect(response).to have_http_status(:ok)
    expect(response.parsed_body.fetch("articles").pluck("id")).to eq(articles.first(2).pluck(:id))
    expect(response.parsed_body["pagination"]).to eq("nextOffset" => 12)
  end

  context "本文に非表示要素がある場合" do
    let(:content) { "<p>本文</p><div hidden=\"\">#{'あ' * 401}</div><iframe>代替本文</iframe>" }
    let(:articles) { [ { id: "hidden-content", content: } ] }

    it "本文のHTMLを維持し、可視本文だけで文字数と読了目安を返す" do
      get "/api/app/articles"

      expect(response).to have_http_status(:ok)
      expect(response.parsed_body.fetch("articles").first).to include(
        "content" => content, "characterCount" => 2, "readingTimeMinutes" => 0.5
      )
      expect(response.headers["Cache-Control"]).to include("no-store")
      expect(response.headers["X-Request-Id"]).to be_present
    end
  end

  it "空ページで追加読み込みを終了する" do
    stub_microcms_get(endpoint:, query: { limit: "10", offset: "20", orders: "-publishedAt" },
                      contents: [], total_count: 15, limit: 10, offset: 20)
    get "/api/app/articles", params: { offset: 20 }

    expect(response.parsed_body).to eq("articles" => [], "pagination" => { "nextOffset" => nil })
  end

  it "上流が続きを示していても空ページなら同じ位置で再取得し続けない" do
    stub_microcms_get(endpoint:, query: { limit: "10", offset: "10", orders: "-publishedAt" },
                      contents: [], total_count: 128, limit: 10, offset: 10)

    get "/api/app/articles", params: { offset: 10 }

    expect(response).to have_http_status(:ok)
    expect(response.parsed_body).to eq("articles" => [], "pagination" => { "nextOffset" => nil })
  end

  [ "-1", "1.5", "0x10", "invalid", { value: "1" }, [ "1" ], nil ].each do |offset|
    it "不正なoffset #{offset} はmicroCMSへ送らず400にする" do
      get "/api/app/articles", params: { offset: }

      expect(response).to have_http_status(:bad_request)
      expect(response.parsed_body.dig("error", "code")).to eq("invalid_request")
      expect(response.headers["Cache-Control"]).to include("no-store")
      expect(a_request(:get, endpoint).with(query: hash_including({}))).not_to have_been_made
    end
  end

  it "upstream通信失敗を成功・空記事として扱わない" do
    stub_request(:get, endpoint).with(query: { limit: "10", offset: "10", orders: "-publishedAt" }).to_raise(Faraday::TimeoutError)
    get "/api/app/articles", params: { offset: 10 }

    expect(response).to have_http_status(:gateway_timeout)
    expect(response.parsed_body.dig("error", "code")).to eq("upstream_timeout")
    expect(response.parsed_body.dig("error", "request_id")).to be_present
    expect(response.headers["Cache-Control"]).to include("no-store")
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
