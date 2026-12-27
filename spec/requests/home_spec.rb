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
end
