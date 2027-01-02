require "rails_helper"

RSpec.describe Api::App::UsersCreateUsecase do
  describe ".call" do
    subject(:result) { described_class.call(name: name, user_id: user_id) }

    let(:name) { "表示名太郎" }
    let(:user_id) { "cookie-user" }
    let(:content_id) { "u-e329d2ee785ead849d97f03f875fd338" }

    before do
      allow(Microcms::Users::UpsertByContentIdService).to receive(:call)
    end

    it "正規コンテンツIDへ保存し、ユーザーIDと表示名を返す" do
      expect(result).to eq(
        {
          json: {
            id: "u-e329d2ee785ead849d97f03f875fd338",
            userId: "cookie-user",
            name: "表示名太郎"
          }
        }
      )
      expect(Microcms::Users::UpsertByContentIdService).to have_received(:call).with(
        content_id: content_id,
        user_id: "cookie-user",
        name: "表示名太郎"
      )
    end

    context "user_idに前後空白がある場合" do
      let(:user_id) { " cookie-user " }

      it "正規化した値で保存・応答する" do
        expect(result.dig(:json, :userId)).to eq("cookie-user")
        expect(Microcms::Users::UpsertByContentIdService).to have_received(:call).with(
          content_id: content_id,
          user_id: "cookie-user",
          name: "表示名太郎"
        )
      end
    end
  end
end
