require "rails_helper"

RSpec.describe Api::App::MasudaRun::RankingsCreateUsecase do
  describe ".call" do
    subject(:result) { described_class.call(score: score, user_id: user_id) }

    let(:score) { 1234 }
    let(:user_id) { "cookie-user" }

    before do
      allow(Ads::PointsGrantService).to receive(:call)
      allow(Microcms::MasudaRun::CreateRankingService).to receive(:call).and_return({ id: "new-ranking-id" })
    end

    it "作成したランキングIDとユーザーIDとスコアをJSON形式で返す" do
      expect(result).to eq(
        {
          json: {
            id: "new-ranking-id",
            userId: "cookie-user",
            score: 1234
          }
        }
      )
    end

    it "ランキング登録後にスコア全額を付与する" do
      result

      expect(Microcms::MasudaRun::CreateRankingService).to have_received(:call).once.ordered
      expect(Ads::PointsGrantService).to have_received(:call).with(user_id: user_id, amount: score).once.ordered
    end

    it "付与に失敗してもランキングを返す" do
      allow(Ads::PointsGrantService).to receive(:call).and_raise(Ads::PointsGrantService::Error, "unavailable")
      allow(Rails.logger).to receive(:warn)

      expect(result[:json][:id]).to eq("new-ranking-id")
      expect(Rails.logger).to have_received(:warn).with(hash_including(event: "masuda_run_points_grant_failed", ranking_id: "new-ranking-id"))
    end

    it "ランキング登録に失敗した場合は付与しない" do
      allow(Microcms::MasudaRun::CreateRankingService).to receive(:call).and_raise(Faraday::TimeoutError)

      expect { result }.to raise_error(Faraday::TimeoutError)
      expect(Ads::PointsGrantService).not_to have_received(:call)
    end

    context "0点の場合" do
      let(:score) { 0 }

      it "ポイントを付与せずランキングを返す" do
        expect(result[:json][:score]).to eq(0)
        expect(Ads::PointsGrantService).not_to have_received(:call)
      end
    end

    [ 1.5, -0.5, nil, true, [], {}, "1.5", Float::NAN, Float::INFINITY ].each do |value|
      context "scoreが#{value.inspect}の場合" do
        let(:score) { value }

        it "外部への登録や付与を行わず拒否する" do
          expect { result }.to raise_error(ArgumentError, "score must be a non-negative integer")
          expect(Microcms::MasudaRun::CreateRankingService).not_to have_received(:call)
          expect(Ads::PointsGrantService).not_to have_received(:call)
        end
      end
    end

    [ [ "1234", 1234 ], [ 1.0, 1 ], [ -0.0, 0 ], [ 9_007_199_254_740_992, 9_007_199_254_740_992 ] ].each do |value, expected|
      context "整数値のscoreが#{value.inspect}の場合" do
        let(:score) { value }

        it "値を変えず整数として登録する" do
          expect(result[:json][:score]).to eq(expected)
        end
      end
    end

    context "scoreが数値でない場合" do
      let(:score) { "abc" }

      it "非数値のスコアを入力エラーとして拒否する" do
        expect { result }.to raise_error(ArgumentError, "score must be a non-negative integer")
      end
    end

    context "scoreが負数の場合" do
      let(:score) { -1 }

      it "負のスコアを入力エラーとして拒否する" do
        expect { result }.to raise_error(ArgumentError, "score must be a non-negative integer")
      end
    end

    context "user_idが空の場合" do
      let(:user_id) { "" }

      it "空のユーザーIDを必須入力エラーとして拒否する" do
        expect { result }.to raise_error(ArgumentError, "user_id is required")
      end
    end

    context "user_idが空白のみの場合" do
      let(:user_id) { "  " }

      it "空白だけのユーザーIDを必須入力エラーとして拒否する" do
        expect { result }.to raise_error(ArgumentError, "user_id is required")
      end
    end

    [ 123, true, false, [], {} ].each do |value|
      context "user_idが文字列でない#{value.inspect}の場合" do
        let(:user_id) { value }

        it "外部処理を呼ばず拒否する" do
          expect { result }.to raise_error(ArgumentError, "user_id must be a string")
          expect(Microcms::MasudaRun::CreateRankingService).not_to have_received(:call)
        end
      end
    end
  end
end
