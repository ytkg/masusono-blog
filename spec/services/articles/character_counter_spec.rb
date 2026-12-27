require "rails_helper"

RSpec.describe Articles::CharacterCounter do
  describe ".call" do
    subject(:result) { described_class.call(html) }

    let(:html) do
      <<~HTML
        <p>本文 <a href="https://example.com/very/long/path">リンク</a></p>
        <figure><img src="https://example.com/image.jpg" alt="代替テキスト"></figure>
        <p>&amp; &nbsp; 🤒</p>
        <script>ignored()</script>
        <style>.ignored { color: red; }</style>
      HTML
    end

    it "HTMLを除去し可視本文の文字数を返す" do
      expect(result).to eq(7)
    end

    context "結合絵文字と結合文字を含む場合" do
      let(:html) { "<p>👨‍👩‍👧‍👦 👩🏽‍💻 🇯🇵 e\u0301</p>" }

      it "表示される書記素ごとに1文字として数える" do
        expect(result).to eq(4)
      end
    end

    context "非表示の本文を含む場合" do
      let(:html) do
        '<p>本文<span hidden>非表示<strong>子孫</strong></span><span aria-hidden="true">視覚</span></p>' \
          '<div hidden="false">非表示</div><div hidden="until-found">検索前は非表示</div><iframe>代替本文</iframe>'
      end

      it "hidden属性の部分木とiframeを除き、aria-hiddenだけの可視本文は残す" do
        expect(result).to eq(4)
      end
    end

    context "空白と不可視文字だけの場合" do
      let(:html) { "<p> \t\n&nbsp;\u200b\u200c\u200d\ufeff</p>" }

      it "可視文字数0を返す" do
        expect(result).to eq(0)
      end
    end

    context "文字の間に不可視文字がある場合" do
      let(:html) { "<p>a\u200db\u200cc\u200b</p>" }

      it "不可視文字を除いた文字数を返す" do
        expect(result).to eq(3)
      end
    end
    context "templateとnoscriptに本文がある場合" do
      let(:html) { "<template>隠す<p>子孫</p></template><noscript>代替本文</noscript><p>見える😊</p>" }

      it "非表示の部分木を文字数に含めない" do
        expect(result).to eq(4)
      end
    end
  end
end
