require "rails_helper"

RSpec.describe "WebHome", type: :request do
  let(:html_headers) { { "ACCEPT" => "text/html" } }

  describe "GET /" do
    before do
      allow(HomeIndexUsecase).to receive(:call).and_return(
        {
          props: {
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

    it "Inertiaページを返す" do
      get "/", headers: html_headers

      expect(response).to have_http_status(:ok)
      expect(response.media_type).to eq("text/html")
      expect(inertia).to be_inertia_response
      expect(inertia).to render_component("home")
      expect(response.body).to include('<script data-page="app" type="application/json">')
      expect(response.body).not_to include("fonts.googleapis.com")
      expect(response.body).not_to include("fonts.gstatic.com")
      expect(inertia.props).to include("app", "flash")
      expect(inertia.props.dig("articles", 0, "id")).to eq("article-1")
    end

    it "gzip圧縮したHTMLを返す" do
      get "/", headers: html_headers.merge("HTTP_ACCEPT_ENCODING" => "gzip")

      expect(response.headers["content-encoding"]).to eq("gzip")
      expect(response.headers["vary"]).to include("Accept-Encoding")
    end
  end

  describe "GET /articles" do
    it "フィードの初回記事とページ位置を返す" do
      allow(ArticlesIndexUsecase).to receive(:call).and_return(
        props: { articles: [ { id: "article-1" } ], pagination: { nextOffset: 10 } }
      )

      get "/articles", headers: html_headers

      expect(response).to have_http_status(:ok)
      expect(inertia).to render_component("articles")
      expect(inertia.props.dig("articles", 0, "id")).to eq("article-1")
      expect(inertia.props.dig("pagination", "nextOffset")).to eq(10)
    end
  end

  describe "GET /about" do
    it "Inertiaページを返す" do
      get "/about", headers: html_headers

      expect(response).to have_http_status(:ok)
      expect(response.media_type).to eq("text/html")
      expect(inertia).to be_inertia_response
      expect(inertia).to render_component("about")
    end
  end

  describe "GET /search" do
    before do
      allow(SearchIndexUsecase).to receive(:call).and_return(
        {
          props: {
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

    it "Inertiaページを返す" do
      get "/search", headers: html_headers

      expect(response).to have_http_status(:ok)
      expect(response.media_type).to eq("text/html")
      expect(inertia).to be_inertia_response
      expect(inertia).to render_component("search")
      expect(inertia.props.dig("articles", 0, "id")).to eq("article-1")
    end
  end

  describe "GET /others" do
    it "Inertiaページを返す" do
      get "/others", headers: html_headers

      expect(response).to have_http_status(:ok)
      expect(response.media_type).to eq("text/html")
      expect(inertia).to be_inertia_response
      expect(inertia).to render_component("others/index")
    end
  end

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
      allow(AuthorShowUsecase).to receive(:call).with(author_id: "9wgrey2lh3").and_return(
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
