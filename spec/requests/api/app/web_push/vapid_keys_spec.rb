require "rails_helper"

RSpec.describe "Api::App::WebPush::VapidKeys", type: :request do
  describe "GET /api/app/web_push/vapid_key.json" do
    before do
      allow(Rails.application.credentials).to receive(:dig).with(:web_push, :vapid_public_key).and_return(" public-vapid-key ")
    end

    it "VAPID公開鍵を返す" do
      get "/api/app/web_push/vapid_key.json"

      expect(response).to have_http_status(:ok)
      expect(response.headers["Cache-Control"]).to eq("no-store")
      expect(JSON.parse(response.body)).to eq({ "publicKey" => "public-vapid-key" })
    end
  end
end
