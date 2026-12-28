require "rails_helper"
require "tmpdir"

RSpec.describe Articles::ApplyTagUpdatesFromFileBatch do
  describe ".call" do
    subject(:result) do
      described_class.call(
        updates_path: updates_path,
        apply_batch: apply_batch,
        backup_batch: backup_batch,
        candidates_batch: candidates_batch
      )
    end

    let(:tagging_dir) { Pathname.new(Dir.mktmpdir("tagging-spec-")) }
    let(:updates_path) { tagging_dir.join("tag-updates.json") }
    let(:apply_batch) { class_double(Articles::ApplyTagUpdatesBatch) }
    let(:backup_batch) { class_double(Articles::BackupToBigqueryBatch) }
    let(:candidates_batch) { class_double(Articles::ExportTaggingCandidatesBatch) }
    let(:updates_json) do
      {
        tag_updates: [
          { id: "article-1", tags: "家族,内省,生き方" }
        ]
      }.to_json
    end
    let(:apply_result) do
      Articles::ApplyTagUpdatesBatch::Result.new(
        updated_count: 1,
        updated_articles: [
          { id: "article-1", tags: "家族,内省,生き方" }
        ]
      )
    end
    let(:backup_result) do
      Articles::BackupToBigqueryBatch::Result.new(
        dataset_id: "blog",
        table_id: "microcms_articles_backup",
        rows_count: 88,
        job_id: "job-1"
      )
    end
    let(:candidates_result) do
      Articles::ExportTaggingCandidatesBatch::Result.new(
        existing_tags: [],
        tagged_articles: [],
        candidate_articles: []
      )
    end

    before do
      FileUtils.mkdir_p(updates_path.dirname)
      updates_path.write(updates_json)
      allow(apply_batch).to receive(:call).with(updates_json: updates_json).and_return(apply_result)
      allow(backup_batch).to receive(:call).and_return(backup_result)
      allow(candidates_batch).to receive(:call).with(limit: "0").and_return(candidates_result)
    end

    after { FileUtils.remove_entry(tagging_dir) }

    it "ファイルの更新結果とバックアップと候補一覧を返す" do
      expect(result).to have_attributes(
        updated_count: 1,
        updated_articles: [
          { id: "article-1", tags: "家族,内省,生き方" }
        ],
        backup: backup_result,
        candidates: candidates_result
      )
    end

    context "更新配列が空の場合" do
      let(:updates_json) { { tag_updates: [] }.to_json }

      it "更新せずバックアップと候補一覧を返す" do
        expect(result).to have_attributes(
          updated_count: 0,
          updated_articles: [],
          backup: backup_result,
          candidates: candidates_result
        )
        expect(apply_batch).not_to have_received(:call)
      end
    end

    context "トップレベルが空のJSON配列の場合" do
      let(:updates_json) { "[]" }

      it "記事更新を行わずバックアップと候補取得を返す" do
        expect(result).to have_attributes(updated_count: 0, updated_articles: [], backup: backup_result, candidates: candidates_result)
        expect(apply_batch).not_to have_received(:call)
      end
    end

    context "更新値が配列でない場合" do
      let(:updates_json) { { tag_updates: "invalid" }.to_json }

      it "更新・バックアップ・候補取得を始めない" do
        expect { result }.to raise_error(described_class::ConfigurationError, "tag updates must be an array")
        expect(apply_batch).not_to have_received(:call)
        expect(backup_batch).not_to have_received(:call)
        expect(candidates_batch).not_to have_received(:call)
      end
    end

    context "ファイルがない場合" do
      before do
        FileUtils.rm_f(updates_path)
      end

      it "見つからない更新ファイルを設定エラーとして拒否する" do
        expect { result }.to raise_error(
          described_class::ConfigurationError,
          "tag updates file does not exist: #{updates_path}"
        )
      end
    end

    context "JSON が不正な場合" do
      let(:updates_json) { "not-json" }

      it "不正な更新ファイルのJSONを設定エラーとして拒否する" do
        expect { result }.to raise_error(
          described_class::ConfigurationError,
          /tag updates file is invalid JSON/
        )
      end
    end
  end
end
