require "rails_helper"

RSpec.describe "Public 404 pages", type: :request do
  [ "/page-that-does-not-exist", "/blog", "/blog/article-1", "/blog/365" ].each do |path|
    it "#{path}でHTTP 404と共通のInertiaページを返す" do
      get path, headers: { "ACCEPT" => "text/html" }

      expect(response).to have_http_status(:not_found)
      expect(response.headers).not_to have_key("Location")
      expect(inertia).to render_component("errors/not_found")
    end
  end

  [ [ "/api/app/missing", "text/html" ], [ "/missing.js", "*/*" ], [ "/missing", "application/json" ] ].each do |path, content_type|
    it "#{path}への#{content_type}リクエストにHTMLページを返さない" do
      get path, headers: { "ACCEPT" => content_type }

      expect(response).to have_http_status(:not_found)
      expect(inertia).not_to be_inertia_response
    end
  end
end
