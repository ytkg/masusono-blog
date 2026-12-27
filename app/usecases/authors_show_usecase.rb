class AuthorsShowUsecase
  def self.call(author_id:)
    author = Author.find(author_id)
    author = Authors::PayloadBuilder.call(author:) if author
    return { props: { author: nil, articles: [] } } if author.nil?

    articles = Articles::PayloadBuilder.collection(Article.for_author(author.fetch(:id)))

    {
      props: {
        author:,
        articles:
      }
    }
  end
end
