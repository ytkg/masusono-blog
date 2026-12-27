class SearchIndexUsecase
  def self.call
    {
      props: {
        articles: Articles::PayloadBuilder.collection(Article.all)
      }
    }
  end
end
