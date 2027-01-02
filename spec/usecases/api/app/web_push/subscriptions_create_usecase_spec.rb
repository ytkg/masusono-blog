require "rails_helper"

RSpec.describe Api::App::WebPush::SubscriptionsCreateUsecase do
  describe ".call" do
    subject(:result) { described_class.call(subscription:) }

    let(:subscription) do
      { endpoint: "https://fcm.googleapis.com/fcm/send/example", keys: { p256dh: "p256dh", auth: "auth" } }
    end

    before do
      allow(Microcms::WebPush::SubscriptionsService).to receive(:upsert).and_return(id: "subscription-id")
    end

    it "正規化したsubscriptionを保存する" do
      expect(result).to eq(json: { id: "subscription-id" })
      expect(Microcms::WebPush::SubscriptionsService).to have_received(:upsert).with(
        endpoint: "https://fcm.googleapis.com/fcm/send/example", p256dh: "p256dh", auth: "auth"
      )
    end

    it "非Pushサービスのendpointを拒否する" do
      subscription[:endpoint] = "https://example.com/internal"

      expect { result }.to raise_error(ArgumentError, "subscription endpoint is invalid")
      expect(Microcms::WebPush::SubscriptionsService).not_to have_received(:upsert)
    end

    it "鍵がないsubscriptionを拒否する" do
      subscription[:keys].delete(:auth)

      expect { result }.to raise_error(ArgumentError, "subscription auth is required")
      expect(Microcms::WebPush::SubscriptionsService).not_to have_received(:upsert)
    end
  end
end
