require "rails_helper"

RSpec.describe "Public authors", type: :request do
  let(:endpoint) { Microcms::Authors::FetchService::ENDPOINT }
  let(:headers) { { "ACCEPT" => "text/html" } }

  it "著者一覧を上流から取得して公開用のプロフィールを返す" do
    stub_microcms_get(endpoint:, query: { limit: "100", offset: "0", orders: "publishedAt" },
                      contents: [ { id: "author-1", name: "著者", title: "肩書き", bio: "紹介" } ])

    get "/authors", headers: headers

    expect(response).to have_http_status(:ok)
    expect(inertia).to render_component("authors/index")
    expect(inertia.props["authors"]).to contain_exactly(
      "id" => "author-1", "name" => "著者", "title" => "肩書き", "bio" => "紹介", "imageUrl" => nil
    )
  end

  it "存在しない著者に404を返し、記事の取得を開始しない" do
    stub_microcms_get(endpoint:, query: { limit: "100", offset: "0", orders: "publishedAt", ids: "missing" }, contents: [])

    get "/authors/missing", headers: headers

    expect(response).to have_http_status(:not_found)
    expect(inertia).to render_component("errors/not_found")
    expect(WebMock).not_to have_requested(:get, Microcms::Articles::FetchService::ENDPOINT).with(query: hash_including({}))
  end
end

RSpec.describe "WebAuthors", type: :request do
  let(:html_headers) { { "ACCEPT" => "text/html" } }

  describe "GET /authors" do
    before do
      allow(AuthorsIndexUsecase).to receive(:call).and_return(
        {
          props: {
            authors: [
              {
                id: "9wgrey2lh3",
                name: "増田",
                title: "友達と行事に全力で参加する人",
                bio: "プロフィール本文",
                imageUrl: "https://images.microcms-assets.io/assets/masuda.webp"
              }
            ]
          }
        }
      )
    end

    it "Inertiaページを返す" do
      get "/authors", headers: html_headers

      expect(response).to have_http_status(:ok)
      expect(response.media_type).to eq("text/html")
      expect(inertia).to be_inertia_response
      expect(inertia).to render_component("authors/index")
      expect(inertia.props.dig("authors", 0, "id")).to eq("9wgrey2lh3")
    end
  end

  describe "GET /zukan" do
    it "著者一覧へリダイレクトする" do
      get "/zukan", headers: html_headers

      expect(response).to redirect_to("/authors")
    end
  end

  describe "GET /authors/:author_id" do
    before do
      allow(AuthorsShowUsecase).to receive(:call).with(author_id: "9wgrey2lh3").and_return(
        {
          props: {
            author: {
                id: "9wgrey2lh3",
                name: "増田"
            },
            articles: [
              {
                id: "article-1",
                title: "記事1"
              }
            ]
          }
        }
      )
    end

    it "著者ページのInertiaページを返す" do
      get "/authors/9wgrey2lh3", headers: html_headers

      expect(response).to have_http_status(:ok)
      expect(inertia).to be_inertia_response
      expect(inertia).to render_component("authors/show")
      expect(inertia.props.dig("author", "id")).to eq("9wgrey2lh3")
      expect(inertia.props.dig("articles", 0, "id")).to eq("article-1")
    end
  end
end
