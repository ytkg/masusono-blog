require "rails_helper"

RSpec.describe Articles::ApplyTagUpdatesBatch do
  describe ".call" do
    subject(:result) do
      described_class.call(
        updates_json: updates_json,
        update_service: update_service
      )
    end

    let(:update_service) { class_double(Microcms::Articles::UpdateTagsService) }
    let(:updates_json) do
      [
        { id: "flrqcz-944", tags: "本,街,思い出" },
        { id: "phuwqibnx7", tags: "街,喫茶店,写真" }
      ].to_json
    end

    before do
      allow(update_service).to receive(:call) do |article_id:, tags:|
        { id: article_id, tags: tags }
      end
    end

    it "更新した記事とタグ一覧と件数を返す" do
      expect(result.updated_count).to eq(2)
      expect(result.updated_articles).to eq([
        { id: "flrqcz-944", tags: "本,街,思い出" },
        { id: "phuwqibnx7", tags: "街,喫茶店,写真" }
      ])
      expect(update_service).to have_received(:call).with(article_id: "flrqcz-944", tags: "本,街,思い出")
      expect(update_service).to have_received(:call).with(article_id: "phuwqibnx7", tags: "街,喫茶店,写真")
    end

    context "tag_updates キーを持つ object の場合" do
      let(:updates_json) do
        {
          tag_updates: [
            { id: "flrqcz-944", tags: "本,街,思い出" }
          ]
        }.to_json
      end

      it "tag_updatesキーの配列から更新記事を返す" do
        expect(result.updated_articles).to eq([
          { id: "flrqcz-944", tags: "本,街,思い出" }
        ])
      end
    end

    context "tags が配列の場合" do
      let(:updates_json) do
        {
          tag_updates: [
            { id: "flrqcz-944", tags: [ "本", "街", "思い出" ] }
          ]
        }.to_json
      end

      it "タグ配列をカンマ区切りに変換して更新する" do
        expect(result.updated_articles).to eq([
          { id: "flrqcz-944", tags: "本,街,思い出" }
        ])
        expect(update_service).to have_received(:call).with(article_id: "flrqcz-944", tags: "本,街,思い出")
      end
    end

    context "JSON が空の場合" do
      let(:updates_json) { "" }

      it "空のJSONを設定エラーとして拒否する" do
        expect { result }.to raise_error(described_class::ConfigurationError, "TAG_UPDATES_JSON is required")
      end
    end

    context "JSON が不正な場合" do
      let(:updates_json) { "not-json" }

      it "不正なJSONを設定エラーとして拒否する" do
        expect { result }.to raise_error(described_class::ConfigurationError, /TAG_UPDATES_JSON is invalid JSON/)
      end
    end

    context "tags が空の場合" do
      let(:updates_json) { [ { id: "flrqcz-944", tags: " " } ].to_json }

      it "空のタグを記事ID付きの設定エラーとして拒否する" do
        expect { result }.to raise_error(
          described_class::ConfigurationError,
          "tag update tags is required for article flrqcz-944"
        )
      end
    end
  end
  [
    [ "null", "tag updates must be an array" ],
    [ '{}', "tag updates must be an array" ],
    [ '[null]', "tag update must be an object" ],
    [ '[{"id":" ","tags":"本"}]', "tag update id is required" ]
  ].each do |updates_json, message|
    it "#{updates_json}は更新前に拒否する" do
      service = class_double(Microcms::Articles::UpdateTagsService, call: nil)
      expect { described_class.call(updates_json:, update_service: service) }
        .to raise_error(described_class::ConfigurationError, message)
      expect(service).not_to have_received(:call)
    end
  end
end
