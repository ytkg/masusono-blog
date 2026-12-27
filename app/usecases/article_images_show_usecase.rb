class ArticleImagesShowUsecase
  def self.call(article_id:, version:)
    # Check publication before accessing image caches, including old URLs.
    article = Article.find(article_id)
    return { found: false } unless article
    return { found: true, redirect_path: Articles::OgpImage.path(article:) } unless version == Articles::OgpImage.version(article:)

    { found: true, image: Articles::OgpImage.call(article:) }
  end
end
