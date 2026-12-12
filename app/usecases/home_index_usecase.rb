class HomeIndexUsecase
  PREVIEW_CACHE_TTL = 5.minutes

  def self.call
    latest_articles = Article.page(limit: 3, offset: 0).fetch(:contents)
    {
      props: {
        articles: ArticlePayloadBuilder.collection(latest_articles),
        editorial: editorial_props
      }
    }
  end

  def self.editorial_props
    edition = Rails.application.config_for(:editorial_home)
    articles = editorial_articles(edition.fetch(:article_ids))
    edition.slice(:theme, :introduction).merge(articles:)
  end
  private_class_method :editorial_props

  def self.editorial_articles(ids)
    return [] if ids.empty?

    Rails.cache.fetch([ "home-editorial", ids ], expires_in: PREVIEW_CACHE_TTL) do
      picks = Article.find_many(ids).index_by { |article| article[:id] }
      ArticlePayloadBuilder.collection(picks.values_at(*ids).compact)
    end
  rescue Microcms::FetchContentsService::FetchError, Faraday::Error, JSON::ParserError => error
    Rails.logger.warn("Home editorial fetch failed: #{error.class.name}")
    []
  end
  private_class_method :editorial_articles
end
