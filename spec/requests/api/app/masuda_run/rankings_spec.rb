require "rails_helper"

RSpec.describe "Api::App::MasudaRun::Rankings", type: :request do
  describe "GET /api/app/masuda_run/rankings.json" do
    before do
      allow(Api::App::MasudaRun::RankingsIndexUsecase).to receive(:call).and_return(
        {
          json: [
            {
              userId: "alice",
              name: "Alice",
              score: 1000,
              rankedAt: "2026/02/11",
              rank: 1
            }
          ]
        }
      )
    end

    it "JSONを返す" do
      get "/api/app/masuda_run/rankings.json"

      expect(response).to have_http_status(:ok)
      expect(response.media_type).to eq("application/json")
      expect(response.headers["Cache-Control"]).to eq("no-store")
      payload = response.parsed_body
      expect(payload).to eq(
        [
          {
            "userId" => "alice",
            "name" => "Alice",
            "score" => 1000,
            "rankedAt" => "2026/02/11",
            "rank" => 1
          }
        ]
      )
    end
  end

  describe "POST /api/app/masuda_run/rankings.json" do
    let(:params) { { score: 1234 } }

    before do
      allow(Api::App::MasudaRun::RankingsCreateUsecase).to receive(:call).and_return(
        {
          json: {
            id: "new-ranking-id",
            userId: "cookie-user",
            score: 1234
          }
        }
      )
    end

    it "request bodyのuserIdを使ってランキングを登録する" do
      post "/api/app/masuda_run/rankings.json", params: params.merge(userId: "cookie-user")

      expect(Api::App::MasudaRun::RankingsCreateUsecase).to have_received(:call).with(score: "1234", user_id: "cookie-user")
      expect(response).to have_http_status(:created)
      expect(response.media_type).to eq("application/json")
      expect(response.headers["Cache-Control"]).to eq("no-store")
      expect(response.parsed_body).to eq(
        {
          "id" => "new-ranking-id",
          "userId" => "cookie-user",
          "score" => 1234
        }
      )
    end

    it "ポイント付与がタイムアウトしても登録成功とno-storeを維持する" do
      allow(Api::App::MasudaRun::RankingsCreateUsecase).to receive(:call).and_call_original
      allow(Microcms::MasudaRun::CreateRankingService).to receive(:call).and_return({ id: "new-ranking-id" })
      stub_request(:post, Ads::PointsGrantService::ENDPOINT).to_timeout

      post "/api/app/masuda_run/rankings.json", params: params.merge(userId: "cookie-user")

      expect(response).to have_http_status(:created)
      expect(response.headers["Cache-Control"]).to eq("no-store")
      expect(response.parsed_body).to eq("id" => "new-ranking-id", "userId" => "cookie-user", "score" => 1234)
      expect(a_request(:post, Ads::PointsGrantService::ENDPOINT)
        .with(body: { userId: "cookie-user", amount: 1234 }.to_json)).to have_been_made.once
    end

    context "実際のスコア検証を使う場合" do
      before do
        allow(Api::App::MasudaRun::RankingsCreateUsecase).to receive(:call).and_call_original
        allow(Microcms::MasudaRun::CreateRankingService).to receive(:call).and_return({ id: "new-ranking-id" })
        allow(Ads::PointsGrantService).to receive(:call)
      end

      [ 1.5, -0.5 ].each do |score|
        it "JSONの小数#{score}を切り捨てず400で拒否する" do
          post "/api/app/masuda_run/rankings.json", params: { userId: "cookie-user", score: score }, as: :json

          expect(response).to have_http_status(:bad_request)
          expect(response.headers["Cache-Control"]).to eq("no-store")
          expect(response.headers["ETag"]).to be_nil
          expect(response.parsed_body).to eq("error" => {
            "code" => "invalid_request", "message" => "score must be a non-negative integer",
            "request_id" => response.headers.fetch("X-Request-Id")
          })
          expect(Microcms::MasudaRun::CreateRankingService).not_to have_received(:call)
          expect(Ads::PointsGrantService).not_to have_received(:call)
        end
      end

      it "JSONの整数値1.0との互換性を維持する" do
        post "/api/app/masuda_run/rankings.json", params: { userId: "cookie-user", score: 1.0 }, as: :json

        expect(response).to have_http_status(:created)
        expect(response.parsed_body).to eq("id" => "new-ranking-id", "userId" => "cookie-user", "score" => 1)
      end

      it "ポイントAPIの上限を超えてもランキング登録の成功を維持する" do
        allow(Ads::PointsGrantService).to receive(:call).and_call_original
        score = Ads::PointsGrantService::MAX_AMOUNT + 1

        post "/api/app/masuda_run/rankings.json", params: { userId: "cookie-user", score: score }, as: :json

        expect(response).to have_http_status(:created)
        expect(response.parsed_body).to eq("id" => "new-ranking-id", "userId" => "cookie-user", "score" => score)
        expect(a_request(:post, Ads::PointsGrantService::ENDPOINT)).not_to have_been_made
      end
    end

    it "フォーム送信でuserIdが欠けている場合は書き込まず400を返す" do
      allow(Api::App::MasudaRun::RankingsCreateUsecase).to receive(:call).and_call_original
      allow(Microcms::MasudaRun::CreateRankingService).to receive(:call)
      allow(Ads::PointsGrantService).to receive(:call)

      post "/api/app/masuda_run/rankings.json", params: params

      expect(response).to have_http_status(:bad_request)
      expect(response.media_type).to eq("application/json")
      expect(response.headers["Cache-Control"]).to eq("no-store")
      expect(response.headers["ETag"]).to be_nil
      request_id = response.headers["X-Request-Id"]
      expect(request_id).to be_present
      expect(response.parsed_body).to eq(
        {
          "error" => {
            "code" => "invalid_request",
            "message" => "user_id is required",
            "request_id" => request_id
          }
        }
      )
      expect(Microcms::MasudaRun::CreateRankingService).not_to have_received(:call)
      expect(Ads::PointsGrantService).not_to have_received(:call)
    end
  end
end
