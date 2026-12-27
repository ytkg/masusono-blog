class ArticlesIndexUsecase
  def self.call
    { props: Articles::PageQuery.call }
  end
end
