class HomeIndexUsecase
  def self.call
    latest = Article.page(limit: 3, offset: 0).fetch(:contents)
    { props: { articles: ArticlePayloadBuilder.collection(latest), editorial: editorial_props } }
  end

  def self.editorial_props
    EditorialArticlesBuilder.call
  rescue Microcms::FetchContentsService::FetchError, Faraday::Error, JSON::ParserError => error
    Rails.logger.warn("Home editorial fetch failed: #{error.class.name}")
    nil
  end
  private_class_method :editorial_props
end
