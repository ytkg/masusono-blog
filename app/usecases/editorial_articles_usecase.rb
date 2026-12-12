class EditorialArticlesUsecase
  def self.call
    edition = Rails.application.config_for(:editorial_home)
    ids = edition.fetch(:article_ids)
    articles = Article.find_many(ids).index_by { |article| article[:id] }
    ordered = ids.filter_map { |id| articles[id] }

    { json: edition.slice(:theme, :introduction).merge(articles: ArticlePayloadBuilder.collection(ordered)) }
  end
end
