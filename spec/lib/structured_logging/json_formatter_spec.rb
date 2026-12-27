require "rails_helper"

RSpec.describe StructuredLogging::JsonFormatter do
  describe "#call" do
    subject(:result) { described_class.new.call(severity, timestamp, nil, message) }

    let(:severity) { "INFO" }
    let(:timestamp) { Time.utc(2026, 8, 31, 1, 2, 3, 456_000) }
    let(:message) { JSON.generate(event: "request_completed", path: "/search", request_id: "request-123") }

    it "構造化イベントを1行のJSONとして出力する" do
      expect(result).to end_with("\n")
      expect(result.count("\n")).to eq(1)
      expect(JSON.parse(result)).to eq(
        {
          "timestamp" => "2026-08-31T01:02:03.456Z",
          "severity" => "info",
          "event" => "request_completed",
          "path" => "/search",
          "request_id" => "request-123"
        }
      )
    end

    context "通常のRailsログの場合" do
      let(:message) { "Started GET \"/search\"" }

      it "messageフィールドを持つJSONとして出力する" do
        expect(JSON.parse(result)).to include(
          "severity" => "info",
          "message" => "Started GET \"/search\""
        )
      end
    end

    context "JSON配列のログの場合" do
      let(:message) { '["one","two"]' }

      it "イベント項目として展開せずmessageに保持する" do
        expect(JSON.parse(result)).to include("message" => message)
      end
    end

    [ nil, 123, { detail: "plain" } ].each do |value|
      context "ログが#{value.inspect}の場合" do
        let(:message) { value }

        it "ログの値を文字列化してmessageへ格納する" do
          expect(JSON.parse(result)).to include("message" => value.to_s)
        end
      end
    end

    context "通常ログに改行と引用符を含む場合" do
      let(:message) { "line 1\n\"line 2\" 日本語" }

      it "元の文字列をJSONの1行に保持する" do
        expect(result.lines.size).to eq(1)
        expect(JSON.parse(result).fetch("message")).to eq(message)
      end
    end
  end
end
