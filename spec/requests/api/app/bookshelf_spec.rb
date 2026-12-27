require "rails_helper"

RSpec.describe "Bookshelf", type: :request do
  let(:article) { { id: "book-article", title: "記事", publishedAt: "2026-01-01T00:00:00Z", content: '<a href="https://amazon.co.jp/dp/4101010013">本</a>' } }
  let(:summary) { { isbn: "9784101010014", title: "吾輩は猫である", author: "夏目, 漱石, 1867-1916" } }

  before do
    stub_microcms_get(endpoint: Microcms::Articles::FetchService::ENDPOINT, query: { limit: "100", offset: "0", orders: "-publishedAt" }, contents: [ article ])
    stub_request(:get, Bookshelf::Catalog::ENDPOINT).with(query: { isbn: "9784101010014" }).to_return(body: [ { summary: summary } ].to_json)
  end

  it "元の書誌テキストと記事リンクをno-storeで返す" do
    get "/api/app/bookshelf"
    expect(response).to have_http_status(:ok)
    expect(response.parsed_body).to eq("books" => [ { "isbn" => "9784101010014", "title" => summary[:title], "author" => summary[:author], "amazonUrl" => "https://www.amazon.co.jp/dp/4101010013", "articles" => [ { "id" => "book-article", "title" => "記事", "publishedAt" => "2026-01-01T00:00:00Z" } ] } ], "partial" => false)
    expect(response.headers["Cache-Control"]).to include("no-store")
  end

  it "公開microCMS APIから最初の10件・100件を超えて記事を取得する" do
    url = Microcms::Articles::FetchService::ENDPOINT
    stub_request(:get, url).with(query: { limit: "100", offset: "0", orders: "-publishedAt" }).to_return(body: { contents: 100.times.map { |i| { id: "plain-#{i}", content: "本文" } }, totalCount: 101, limit: 100, offset: 0 }.to_json)
    stub_request(:get, url).with(query: { limit: "100", offset: "100", orders: "-publishedAt" }).to_return(body: { contents: [ article ], totalCount: 101, limit: 100, offset: 100 }.to_json)
    get "/api/app/bookshelf"
    expect(response.parsed_body.fetch("books").size).to eq(1)
  end

  context "公開日が存在しない場合" do
    let(:article) { super().merge(publishedAt: "2026-02-29T00:00:00Z") }

    it "不正な記事から書誌を取得せず空の本棚を返す" do
      get "/api/app/bookshelf"
      expect(response).to have_http_status(:ok)
      expect(response.parsed_body).to eq("books" => [], "partial" => false)
      expect(response.headers["Cache-Control"]).to include("no-store")
      expect(a_request(:get, Bookshelf::Catalog::ENDPOINT).with(query: hash_including({}))).not_to have_been_made
    end
  end

  context "書誌情報がない場合" do
    let(:summary) { { isbn: "9784101010014", title: "吾輩は猫である", author: "" } }

    it "正常な空の本棚を返す" do
      get "/api/app/bookshelf"
      expect(response.parsed_body).to eq("books" => [], "partial" => false)
    end
  end

  context "書誌情報が異なる版の場合" do
    let(:summary) { { isbn: "9780804429573", title: "別版", author: "著者" } }

    it "別の版で代替せず本棚を返す" do
      get "/api/app/bookshelf"
      expect(response.parsed_body.fetch("books")).to be_empty
    end
  end

  it "書誌取得の失敗を本なしと区別し次の起動では取得できる" do
    stub_request(:get, Bookshelf::Catalog::ENDPOINT).with(query: { isbn: "9784101010014" }).to_return(status: 429).then.to_return(body: [ { summary: summary } ].to_json)
    get "/api/app/bookshelf"
    expect(response).to have_http_status(:bad_gateway)
    expect(response.parsed_body.dig("error", "request_id")).to be_present
    expect(response.headers["Cache-Control"]).to include("no-store")
    get "/api/app/bookshelf"
    expect(response.parsed_body.fetch("books").size).to eq(1)
  end

  it "不正な書誌情報を空の本棚でなく通信失敗として扱う" do
    stub_request(:get, Bookshelf::Catalog::ENDPOINT).with(query: { isbn: "9784101010014" }).to_return(body: "{broken")
    get "/api/app/bookshelf"
    expect(response).to have_http_status(:bad_gateway)
    expect(response.parsed_body.dig("error", "code")).to eq("upstream_error")
  end

  it "上流のタイムアウトを共通エラーとして返す" do
    stub_request(:get, Microcms::Articles::FetchService::ENDPOINT).with(query: { limit: "100", offset: "0", orders: "-publishedAt" }).to_raise(Faraday::TimeoutError)
    get "/api/app/bookshelf"
    expect(response).to have_http_status(:gateway_timeout)
    expect(response.parsed_body.dig("error", "code")).to eq("upstream_timeout")
  end

  it "上流のレート制限をno-storeの共通エラーとして返す" do
    allow(Bookshelf::Cover).to receive(:call).with("9784101010014").and_raise(Bookshelf::Cover::RateLimited)
    get "/api/app/bookshelf/9784101010014/cover"
    expect(response).to have_http_status(:service_unavailable)
    expect(response.parsed_body.dig("error", "code")).to eq("upstream_rate_limited")
    expect(response.headers["Cache-Control"]).to include("no-store")
  end

  it "不正なIDでは書影を返さない" do
    get "/api/app/bookshelf/B012345678/cover"
    expect(response.parsed_body).to eq("cover" => nil)
    expect(response.headers["Cache-Control"]).to include("no-store")
  end
end
