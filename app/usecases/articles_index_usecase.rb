class ArticlesIndexUsecase
  def self.call
    { props: ArticlesPageQuery.call }
  end
end
