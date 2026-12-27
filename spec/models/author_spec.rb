require "rails_helper"

RSpec.describe Author do
  describe ".find" do
    subject(:result) { described_class.find(author_id) }

    let(:author_id) { "author-1" }

    before do
      allow(Microcms::Authors::FetchService).to receive(:call)
        .with(ids: "author-1")
        .and_return([ { id: author_id, name: "著者" } ])
    end

    it "指定IDの著者情報を返す" do
      expect(result).to eq({ id: author_id, name: "著者" })
    end

    context "IDが空の場合" do
      let(:author_id) { "" }

      it "著者を取得せずnilを返す" do
        expect(result).to be_nil
      end
    end
  end
end
