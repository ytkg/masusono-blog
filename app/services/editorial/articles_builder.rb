module Editorial
  class ArticlesBuilder
    def self.call
      edition = Schedule.call
      return { theme: "", introduction: "", articles: [] } unless edition

      article_ids = edition.fetch(:article_ids)
      articles_by_id = Article.find_many(article_ids).index_by { |article| article[:id] }
      articles = articles_by_id.values_at(*article_ids).compact

      edition.slice(:theme, :introduction).merge(articles: Articles::PayloadBuilder.collection(articles))
    end
  end
end
