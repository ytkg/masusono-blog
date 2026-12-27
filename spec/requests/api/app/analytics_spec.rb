require "rails_helper"

RSpec.describe "Analytics configuration", type: :request do
  before do
    allow(ENV).to receive(:[]).and_call_original
    allow(ENV).to receive(:[]).with("GA4_MEASUREMENT_ID").and_return(measurement_id)
    allow(Rails.env).to receive(:production?).and_return(production)
    host! host
  end

  let(:measurement_id) { "G-5930S30RWS" }
  let(:production) { true }
  let(:host) { "masusono.com" }

  it "本番公開ホストだけに計測IDを出力する" do
    get "/about", headers: { "ACCEPT" => "text/html" }
    expect(response.body).to include('<meta name="ga4-measurement-id" content="G-5930S30RWS">')
  end

  context "開発環境の場合" do
    let(:production) { false }

    it "計測IDを出力しない" do
      get "/about", headers: { "ACCEPT" => "text/html" }
      expect(response.body).not_to include('name="ga4-measurement-id"')
    end
  end

  context "プレビューホストの場合" do
    let(:host) { "masusono-preview-332902117625.asia-northeast1.run.app" }

    it "計測IDを出力しない" do
      get "/about", headers: { "ACCEPT" => "text/html" }
      expect(response.body).not_to include('name="ga4-measurement-id"')
    end
  end

  context "計測IDが未設定の場合" do
    let(:measurement_id) { nil }

    it "計測なしで正常にページを描画する" do
      get "/about", headers: { "ACCEPT" => "text/html" }
      expect(response).to have_http_status(:ok)
      expect(response.body).not_to include('name="ga4-measurement-id"')
    end
  end

  it "公開ページへの遷移に備えて管理ツール画面に未実行の計測設定を保持する" do
    get "/others", headers: { "ACCEPT" => "text/html" }
    expect(response.body).to include('name="ga4-measurement-id"')
    expect(response.body).not_to include("googletagmanager.com")
  end
  describe "GET /api/app/analytics.json" do
    let(:browser_id) { "11111111-1111-4111-8111-111111111111" }

    let(:legacy_excluded_ids) { browser_id }

    before do
      allow(ENV).to receive(:fetch).with("GA4_EXCLUDED_BROWSER_IDS", "").and_return(legacy_excluded_ids)
    end

    it "旧除外環境変数を無視し現在のCookieの判定だけをキャッシュせずに返す" do
      get "/api/app/analytics.json", headers: { "Cookie" => "user_id=#{browser_id}" }
      expect(response.parsed_body).to eq("allowed" => true)
      expect(response.headers["Cache-Control"]).to include("no-store")
    end

    context "除外ブラウザの場合" do
      let(:browser_id) { "1fa05d1c-e9d5-4fc7-b0d2-578bc6951e0c" }
      let(:legacy_excluded_ids) { "" }

      it "除外リストを公開せず計測対象外にする" do
        get "/api/app/analytics.json", headers: { "Cookie" => "user_id=#{browser_id}" }
        expect(response.parsed_body).to eq("allowed" => false)
        get "/about"
        expect(response.body).not_to include(*Api::App::AnalyticsShowUsecase::EXCLUDED_BROWSER_IDS)
      end
    end

    it "Cookieが欠落または不正なら計測を許可せずクエリの識別子も無視する" do
      get "/api/app/analytics.json", params: { user_id: browser_id }
      expect(response.parsed_body).to eq("allowed" => false)
      get "/api/app/analytics.json", headers: { "Cookie" => "user_id=invalid" }
      expect(response.parsed_body).to eq("allowed" => false)
    end
  end
end
