require "rails_helper"

RSpec.describe "Opening quiz", type: :request do
  let(:endpoint) { Microcms::Articles::FetchService::ENDPOINT }
  let(:query) { { limit: "100", offset: "0", orders: "-publishedAt" } }
  let(:author) { { id: "author-1", name: "増田", bio: "プロフィール" } }

  before do
    stub_microcms_get(
      endpoint: Microcms::Authors::FetchService::ENDPOINT,
      query: query.merge(orders: "publishedAt"),
      contents: [ author ]
    )
  end

  it "公開記事を現在の公開著者に照合し、出題に必要な項目だけ返す" do
    stub_microcms_get(
      endpoint:,
      query:,
      contents: [
        { id: "public-1", title: "散歩", content: "<p>駅を出た。</p>", author:, tags: "日常" },
        { id: "unknown", title: "著者不明", author: "増田" },
        { id: "retired", title: "別の著者", author: { id: "former", name: "元メンバー" } }
      ]
    )

    get "/api/app/opening_quiz"

    expect(response).to have_http_status(:ok)
    expect(response.parsed_body).to eq(
      "authors" => [ { "id" => "author-1", "name" => "増田" } ],
      "articles" => [ { "id" => "public-1", "title" => "散歩", "authorId" => "author-1", "content" => "<p>駅を出た。</p>" } ]
    )
    expect(response.headers["Cache-Control"]).to include("no-store")
  end

  it "上流のタイムアウトを共通エラーで返す" do
    stub_request(:get, endpoint).with(query:).to_raise(Faraday::TimeoutError)

    get "/api/app/opening_quiz"

    expect(response).to have_http_status(:gateway_timeout)
    expect(response.parsed_body.dig("error", "code")).to eq("upstream_timeout")
    expect(response.parsed_body.dig("error", "request_id")).to be_present
    expect(response.headers["Cache-Control"]).to include("no-store")
  end
end
