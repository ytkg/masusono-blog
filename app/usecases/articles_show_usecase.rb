class ArticlesShowUsecase
  def self.call(article_id:)
    article = Article.find(article_id)
    unless article
      return {
        props: { article: nil, relatedArticles: [], yearAgoArticles: [], ogpImagePath: nil }
      }
    end

    related_articles = Articles::RelatedBuilder.call(article:)
    year_ago_articles = Articles::YearAgoBuilder.call(article:)
    image = Articles::OgpImage.path(article:)
    article = Articles::PayloadBuilder.call(article:)

    {
      props: {
        article: article,
        relatedArticles: related_articles,
        yearAgoArticles: year_ago_articles,
        ogpImagePath: image
      }
    }
  end
end
