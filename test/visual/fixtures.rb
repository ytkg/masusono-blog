# These fixtures are loaded only by the visual-test server in development.
module VisualTestFixtures
  AUTHORS = [
    {
      id: "visual-author-1",
      name: "増田愛美",
      title: "日常の発見を記録する人",
      bio: "散歩と食事が好きです。気になった出来事を、肩の力を抜いて書いています。"
    },
    {
      id: "visual-author-2",
      name: "チャーリー",
      title: "街を歩く人",
      bio: "寄り道で見つけたものや、友人との会話を記事にしています。"
    }
  ].freeze

  ARTICLES = [
    {
      id: "visual-article-1",
      title: "週末の散歩で見つけたもの",
      publishedAt: "2026-01-15T12:00:00+09:00",
      content: "<p>駅を出て、いつもと違う道を歩きました。角を曲がると、小さな喫茶店を見つけました。</p><p>ゆっくり過ごした週末の記録です。</p>",
      tags: "日常,散歩",
      author: AUTHORS[0]
    },
    {
      id: "visual-article-2",
      title: "友人と食べた昼ごはん",
      publishedAt: "2026-01-12T12:00:00+09:00",
      content: "<p>久しぶりに友人と集まりました。近所のお店で、今日のおすすめを頼みました。</p>",
      tags: "日常,ごはん",
      author: AUTHORS[1]
    }
  ].freeze

  EDITORIAL_ARTICLES = [
    ARTICLES[0].merge(id: "1us1swtyc", title: "思ってたんと違う。"),
    ARTICLES[1].merge(id: "p9f5pegwpb", title: "聞き間違い？")
  ].freeze

  METRICS = {
    distribution: Array.new(11) { |index| { minChars: index * 200, maxChars: index == 10 ? nil : index * 200 + 199, articles: index.zero? ? 2 : 0 } },
    rows: [
      { label: "全体", articles: "2 本", chars: "96 字", averageChars: "48 字" },
      { label: "増田愛美", articles: "1 本", chars: "60 字", averageChars: "60 字" },
      { label: "チャーリー", articles: "1 本", chars: "36 字", averageChars: "36 字" }
    ],
    trend: {
      title: "推移",
      description: "線は7日間移動平均、数値は累積実数（凡例は最新日・カーソルは選択日）。",
      series: [
        { key: :totalArticles, label: "総記事数", unit: "本", finalValue: "2 本" },
        { key: :totalChars, label: "総文字数", unit: "字", finalValue: "96 字" }
      ],
      points: [
        { date: "2026-01-12", label: "2026/01/12", totalArticles: 1, totalChars: 36, actualValues: { totalArticles: 1, totalChars: 36 } },
        { date: "2026-01-13", label: "2026/01/13", totalArticles: 1, totalChars: 36, actualValues: { totalArticles: 1, totalChars: 36 } },
        { date: "2026-01-14", label: "2026/01/14", totalArticles: 1, totalChars: 36, actualValues: { totalArticles: 1, totalChars: 36 } },
        { date: "2026-01-15", label: "2026/01/15", totalArticles: 1.25, totalChars: 51, actualValues: { totalArticles: 2, totalChars: 96 } }
      ]
    }
  }.freeze

  RANKINGS = [
    { userId: "visual-runner-1", name: "増田愛美", score: 2400, rankedAt: "2026/01/15", rank: 1 },
    { userId: "visual-runner-2", name: "チャーリー", score: 1800, rankedAt: "2026/01/12", rank: 2 }
  ].freeze

  ADMIN_MEDIA = [
    {
      id: "visual-media-1",
      url: "http://localhost:3000/icons/icon-512.png",
      width: 512,
      height: 512,
      alt: "増田とその他！のアイコン",
      createdAt: "2026-01-15T12:00:00+09:00",
      tags: [ "アイコン" ]
    },
    {
      id: "visual-media-2",
      url: "http://localhost:3000/favicon.png",
      width: 64,
      height: 64,
      alt: "サイトのファビコン",
      createdAt: "2026-01-12T12:00:00+09:00",
      tags: [ "サイト" ]
    }
  ].freeze

  module Editorial
    def call
      super(today: Date.new(2026, 12, 28), editions: [ {
        week_start: "2026-12-28",
        published_on: "2026-12-28",
        theme: "思い込み",
        introduction: "大人になったらできるはずだったこと。友だちのひと言で、引っ込んだ涙。思っていたのと少し違った、ふたりの話。",
        article_ids: VisualTestFixtures::EDITORIAL_ARTICLES.pluck(:id)
      } ])
    end
  end

  module Articles
    def fetch_by_filter(filters) = []

    def all = VisualTestFixtures::ARTICLES

    def page(limit:, offset:)
      { contents: VisualTestFixtures::ARTICLES.slice(offset, limit) || [], total_count: VisualTestFixtures::ARTICLES.size }
    end

    def find(id)
      if id == "1cxjrah487"
        return VisualTestFixtures::ARTICLES[1].merge(id: id, title: "私に秋服を着させてくれ", tags: "秋服")
      end

      VisualTestFixtures::ARTICLES.find { |article| article[:id] == id } ||
        VisualTestFixtures::EDITORIAL_ARTICLES.find { |article| article[:id] == id }
    end

    def find_many(ids) = ids.filter_map { |id| find(id) }

    def for_author(author_id) = VisualTestFixtures::ARTICLES.select { |article| article[:author][:id] == author_id }
  end

  module Authors
    def all = VisualTestFixtures::AUTHORS

    def find(id) = VisualTestFixtures::AUTHORS.find { |author| author[:id] == id }
  end

  module Numbers
    def call = { metrics: VisualTestFixtures::METRICS }
  end

  module Rankings
    def call = { json: VisualTestFixtures::RANKINGS }
  end

  module AdminAuth
    def login(username:, password:)
      return unless username == "visual-owner" && password == "visual-password"

      { "access_token" => "visual-access", "refresh_token" => "visual-refresh" }
    end

    def verify(access_token:) = access_token == "visual-access"

    def refresh(refresh_token:)
      return unless refresh_token == "visual-refresh"

      { "access_token" => "visual-access", "refresh_token" => "visual-refresh" }
    end
  end

  module AdminMedia
    def call(query:, page:, cursor: nil)
      {
        props: {
          media: VisualTestFixtures::ADMIN_MEDIA,
          total_count: VisualTestFixtures::ADMIN_MEDIA.length,
          has_more: false,
          next_token: nil,
          page: page.to_i,
          query: query
        }
      }
    end
  end
end
