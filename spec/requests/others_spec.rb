require "rails_helper"

RSpec.describe "WebOthers", type: :request do
  let(:html_headers) { { "ACCEPT" => "text/html" } }

  describe "GET /others" do
    it "Inertiaページを返す" do
      get "/others", headers: html_headers

      expect(response).to have_http_status(:ok)
      expect(response.media_type).to eq("text/html")
      expect(inertia).to be_inertia_response
      expect(inertia).to render_component("others/index")
    end
  end
end
