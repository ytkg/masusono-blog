class HomeIndexUsecase
  def self.call
    latest = Article.page(limit: 3, offset: 0).fetch(:contents)
    { props: { articles: ArticlePayloadBuilder.collection(latest) } }
  end
end
