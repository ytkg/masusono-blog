require "rails_helper"

RSpec.describe "WebSearch", type: :request do
  describe "GET /search" do
    it "Inertiaページを返す" do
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

      get "/search", headers: { "ACCEPT" => "text/html" }

      expect(response).to have_http_status(:ok)
      expect(response.media_type).to eq("text/html")
      expect(inertia).to be_inertia_response
      expect(inertia).to render_component("search")
      expect(inertia.props.dig("articles", 0, "id")).to eq("article-1")
    end
  end
end
