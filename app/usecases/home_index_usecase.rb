class HomeIndexUsecase
  PREVIEW_CACHE_TTL = 5.minutes

  def self.call
    latest_articles = Article.page(limit: 3, offset: 0).fetch(:contents)
    {
      props: {
        articles: ArticlePayloadBuilder.collection(latest_articles),
        calendarArticle: year_ago_article_props(Time.current.to_date)
      }
    }
  end

  def self.year_ago_article_props(date)
    Rails.cache.fetch([ "home-calendar-preview-v2", date.iso8601 ], expires_in: PREVIEW_CACHE_TTL) do
      article = YearAgoArticlesBuilder.latest_for(date:)
      ArticlePayloadBuilder.call(article:) if article
    end
  end
  private_class_method :year_ago_article_props
end
