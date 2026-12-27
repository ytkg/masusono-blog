require "rails_helper"

RSpec.describe Articles::BackupToBigqueryBatch do
  include ActiveSupport::Testing::TimeHelpers
  describe ".call" do
    subject(:result) do
      described_class.call(
        project_id: "test-project",
        dataset_id: "blog_backup",
        bigquery: bigquery,
        article_fetcher: article_fetcher,
        clock: -> { Time.utc(2026, 6, 6, 1, 2, 3) }
      )
    end

    let(:bigquery) { instance_double("Google::Cloud::Bigquery::Project") }
    let(:dataset) { instance_double("Google::Cloud::Bigquery::Dataset") }
    let(:table) { instance_double("Google::Cloud::Bigquery::Table") }
    let(:schema) { instance_double("Google::Cloud::Bigquery::Schema") }
    let(:load_job) { instance_double("Google::Cloud::Bigquery::LoadJob", wait_until_done!: true, failed?: false, job_id: "job-1") }
    let(:article_fetcher) { class_double(Microcms::Articles::FetchService) }
    let(:articles) do
      [
        {
          id: "fo_tkdv5ujt",
          createdAt: "2026-06-04T16:17:03.115Z",
          updatedAt: "2026-06-04T16:46:31.330Z",
          publishedAt: "2026-06-04T16:17:03.115Z",
          revisedAt: "2026-06-04T16:46:31.330Z",
          title: "書き出し",
          author: {
            id: "kejk_o44e1",
            name: "その他1",
            title: "生活を検証する考察エンジニア",
            bio: "便利さを検証する人",
            icon: {
              url: "https://images.microcms-assets.io/assets/other-1.webp",
              height: 1024,
              width: 1024
            }
          },
          content: "<p>本文です</p>",
          tags: "これは, テスト,,です "
        }
      ]
    end

    before do
      allow(article_fetcher).to receive(:call).and_return(articles)
      allow(bigquery).to receive(:dataset).with("blog_backup").and_return(nil)
      allow(bigquery).to receive(:create_dataset).with("blog_backup", location: "asia-northeast1").and_return(dataset)
      allow(dataset).to receive(:table).with("microcms_articles_backup").and_return(nil)
      allow(dataset).to receive(:create_table).with("microcms_articles_backup").and_yield(schema).and_return(table)
      allow(schema).to receive(:string)
      allow(schema).to receive(:timestamp)
      allow(schema).to receive(:integer)
      allow(schema).to receive(:json)
      allow(dataset).to receive(:load_job) do |table_id, file_path, format:, write:, &block|
        config = instance_double("Google::Cloud::Bigquery::LoadJob::Updater")
        allow(config).to receive(:location=)
        block.call(config)

        @loaded_table_id = table_id
        @loaded_file_path = file_path
        @loaded_format = format
        @loaded_write = write
        @loaded_rows = File.readlines(file_path).map { |line| JSON.parse(line) }
        load_job
      end
    end

    it "全記事をJSONで上書き保存し件数とジョブIDを返す" do
      expect(result).to have_attributes(
        dataset_id: "blog_backup",
        table_id: "microcms_articles_backup",
        rows_count: 1,
        job_id: "job-1"
      )
      expect(@loaded_table_id).to eq("microcms_articles_backup")
      expect(@loaded_format).to eq("json")
      expect(@loaded_write).to eq("truncate")
      expect(@loaded_rows).to contain_exactly(
        {
          "id" => "fo_tkdv5ujt",
          "created_at" => "2026-06-04T16:17:03.115Z",
          "updated_at" => "2026-06-04T16:46:31.330Z",
          "published_at" => "2026-06-04T16:17:03.115Z",
          "revised_at" => "2026-06-04T16:46:31.330Z",
          "title" => "書き出し",
          "author_id" => "kejk_o44e1",
          "author_name" => "その他1",
          "author_title" => "生活を検証する考察エンジニア",
          "author_bio" => "便利さを検証する人",
          "author_icon_url" => "https://images.microcms-assets.io/assets/other-1.webp",
          "author_icon_height" => 1024,
          "author_icon_width" => 1024,
          "content" => "<p>本文です</p>",
          "tags" => "これは, テスト,,です ",
          "raw" => {
            "id" => "fo_tkdv5ujt",
            "createdAt" => "2026-06-04T16:17:03.115Z",
            "updatedAt" => "2026-06-04T16:46:31.330Z",
            "publishedAt" => "2026-06-04T16:17:03.115Z",
            "revisedAt" => "2026-06-04T16:46:31.330Z",
            "title" => "書き出し",
            "author" => {
              "id" => "kejk_o44e1",
              "name" => "その他1",
              "title" => "生活を検証する考察エンジニア",
              "bio" => "便利さを検証する人",
              "icon" => {
                "url" => "https://images.microcms-assets.io/assets/other-1.webp",
                "height" => 1024,
                "width" => 1024
              }
            },
            "content" => "<p>本文です</p>",
            "tags" => "これは, テスト,,です "
          },
          "backed_up_at" => "2026-06-06T01:02:03.000000Z"
        }
      )
      expect(load_job).to have_received(:wait_until_done!)
      expect(schema).to have_received(:string).with("id", mode: :required)
      expect(schema).to have_received(:string).with("tags")
      expect(schema).to have_received(:json).with("raw")
      expect(schema).to have_received(:timestamp).with("backed_up_at", mode: :required)
    end

    context "dataset と table が存在する場合" do
      before do
        allow(bigquery).to receive(:dataset).with("blog_backup").and_return(dataset)
        allow(dataset).to receive(:table).with("microcms_articles_backup").and_return(table)
      end

      it "既存のデータセットとテーブルを再作成しない" do
        result

        expect(bigquery).not_to have_received(:create_dataset)
        expect(dataset).not_to have_received(:create_table)
      end
    end

    context "著者のメタデータがオブジェクトでない場合" do
      let(:articles) { [ { id: "article", author: "invalid" } ] }

      it "元データを保ち、展開できない著者項目をnullにする" do
        expect(result.rows_count).to eq(1)
        expect(@loaded_rows.sole).to include("id" => "article", "author_name" => nil, "author_icon_url" => nil)
        expect(@loaded_rows.sole.fetch("raw")).to eq("id" => "article", "author" => "invalid")
      end
    end

    context "環境変数が足りない場合" do
      subject(:result) do
        described_class.call(
          project_id: " ",
          dataset_id: "blog_backup",
          bigquery: bigquery,
          article_fetcher: article_fetcher
        )
      end

      it "プロジェクトIDが未設定であることを設定エラーとして返す" do
        expect { result }.to raise_error(described_class::ConfigurationError, "BIGQUERY_PROJECT_ID is required")
      end
    end

    context "実際の記事取得が不正なcontentsを返す場合" do
      let(:article_fetcher) { Microcms::Articles::FetchService }

      before do
        allow(article_fetcher).to receive(:call).and_call_original
        stub_microcms_get(
          endpoint: Microcms::Articles::FetchService::ENDPOINT,
          query: { limit: 100, offset: 0, orders: "-publishedAt" }, contents: {}
        )
      end

      it "正常0件として既存バックアップをtruncateしない" do
        expect { result }.to raise_error(Microcms::FetchContentsService::FetchError)
        expect(dataset).not_to have_received(:load_job)
      end
    end

    context "load jobの作成が例外を返す場合" do
      before do
        allow(dataset).to receive(:load_job) do |_table_id, file_path, **_options|
          @loaded_file_path = file_path
          raise "fixture load failure"
        end
      end

      it "例外を伝播し、一時ファイルを残さない" do
        expect { result }.to raise_error(RuntimeError, "fixture load failure")
        expect(File.exist?(@loaded_file_path)).to be(false)
      end
    end

    context "load jobの待機が例外を返す場合" do
      before { allow(load_job).to receive(:wait_until_done!).and_raise("fixture wait failure") }

      it "例外を伝播し、一時ファイルを残さない" do
        expect { result }.to raise_error(RuntimeError, "fixture wait failure")
        expect(File.exist?(@loaded_file_path)).to be(false)
      end
    end

    context "load job が失敗した場合" do
      before do
        allow(load_job).to receive(:failed?).and_return(true)
        allow(load_job).to receive(:error).and_return({ "message" => "invalid json" })
      end

      it "ジョブの失敗理由をロードエラーとして返す" do
        expect { result }.to raise_error(described_class::LoadError, /invalid json/)
      end
    end

    context "load jobが主エラーを持たない場合" do
      before do
        allow(load_job).to receive(:failed?).and_return(true)
        allow(load_job).to receive(:error).and_return(nil)
      end

      it "errorsの詳細を伝える" do
        allow(load_job).to receive(:errors).and_return([ { "message" => "bad row" } ])

        expect { result }.to raise_error(described_class::LoadError, /bad row/)
      end

      it "詳細のないジョブでも失敗を伝える" do
        allow(dataset).to receive(:load_job).and_return(instance_double("Google::Cloud::Bigquery::LoadJob", wait_until_done!: true, failed?: true))

        expect { result }.to raise_error(described_class::LoadError, "unknown BigQuery load error")
      end
    end

    it "時計を指定しない場合は現在時刻を保存する" do
      travel_to(Time.utc(2026, 10, 25)) do
        described_class.call(project_id: "test-project", dataset_id: "blog_backup", bigquery:, article_fetcher:)

        expect(@loaded_rows.sole.fetch("backed_up_at")).to eq(Time.current.utc.iso8601(6))
      end
    end

    context "Application Default Credentials が見つからない場合" do
      subject(:result) do
        described_class.call(
          project_id: "test-project",
          dataset_id: "blog_backup",
          article_fetcher: article_fetcher
        )
      end

      before do
        allow(ENV).to receive(:[]).and_call_original
        allow(ENV).to receive(:[]).with("GOOGLE_APPLICATION_CREDENTIALS").and_return(nil)
        allow(File).to receive(:exist?).and_call_original
        allow(File).to receive(:exist?).with(%r{/\.config/gcloud/application_default_credentials\.json\z}).and_return(false)
      end

      it "認証情報の設定手順を含む設定エラーを返す" do
        expect { result }.to raise_error(
          described_class::ConfigurationError,
          /gcloud auth application-default login/
        )
      end
    end
  end
  context "データセットが未設定の場合" do
    it "記事取得やBigQuery操作を始めない" do
      bigquery = instance_double("Google::Cloud::Bigquery::Project", dataset: nil)
      fetcher = class_double(Microcms::Articles::FetchService, call: [])

      expect { described_class.call(project_id: "project", dataset_id: " ", bigquery:, article_fetcher: fetcher) }
        .to raise_error(described_class::ConfigurationError, "BIGQUERY_DATASET_ID is required")
      expect(bigquery).not_to have_received(:dataset)
      expect(fetcher).not_to have_received(:call)
    end
  end
end
