require "rails_helper"

RSpec.describe Microcms::Users::Client do
  describe "#fetch_contents" do
    subject(:result) { client.fetch_contents(filters:, limit:) }

    let(:endpoint) { "https://example.test/api/v1/users" }
    let(:filters) { "user_id[equals]cookie-user" }
    let(:limit) { 1 }
    let(:client) { described_class.new(endpoint:, api_key: "test-api-key") }
    let(:contents) { [ { "id" => "u_1", "user_id" => "cookie-user", "name" => "表示名太郎" } ] }
    let(:response_status) { 200 }
    let(:response_body) { { contents: }.to_json }

    before do
      query = { "limit" => "1", "filters" => filters }
      stub_request(:get, endpoint)
        .with(query:, headers: microcms_request_headers)
        .to_return(status: response_status, body: response_body, headers: json_response_headers)
    end

    context "正常なcontents配列が返る場合" do
      it "取得したcontents配列を返す" do
        expect(result).to eq(contents)
      end
    end

    context "contentsが配列でない場合" do
      let(:contents) { { "id" => "u_1" } }

      it "contentsが配列でなければ空の一覧を返す" do
        expect(result).to eq([])
      end
    end

    context "JSONが不正な場合" do
      let(:response_body) { "not json" }

      it "不正なJSONから空の一覧を返す" do
        expect(result).to eq([])
      end
    end

    context "microCMSが失敗した場合" do
      let(:response_status) { 503 }
      let(:response_body) { "upstream unavailable" }

      it "上流の取得失敗をエラーとして返す" do
        expect { result }.to raise_error(
          Microcms::FetchContentsService::FetchError,
          "microCMS request failed: status=503"
        )
      end
    end
  end
  describe "#fetch_content" do
    subject(:result) { client.fetch_content(content_id: "user-1") }

    let(:client) { described_class.new(endpoint: "https://example.test/users", api_key: "test-api-key") }
    let(:status) { 200 }
    let(:body) { { id: "user-1", name: "名前" }.to_json }

    before do
      stub_request(:get, "https://example.test/users/user-1")
        .with(headers: microcms_request_headers)
        .to_return(status:, body:)
    end

    it "単一ユーザーを取得する" do
      expect(result).to eq("id" => "user-1", "name" => "名前")
    end

    context "ユーザーが削除されている場合" do
      let(:status) { 404 }
      let(:body) { "not found" }
      it "削除されたユーザーのデータを空のハッシュとして返す" do
        is_expected.to eq({})
      end
    end

    context "成功応答のJSONが壊れている場合" do
      let(:body) { "invalid json" }
      it "不正なJSONのユーザーデータを空のハッシュとして返す" do
        is_expected.to eq({})
      end
    end

    context "サービスが失敗した場合" do
      let(:status) { 503 }
      let(:body) { "unavailable" }

      it "ユーザー不在として扱わずエラーを返す" do
        expect { result }.to raise_error(Microcms::FetchContentsService::FetchError, "microCMS request failed: status=503")
      end
    end
  end
end
