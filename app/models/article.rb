class Article
  def self.all
    normalize(Microcms::Articles::FetchService.execute)
  end

  def self.page(limit:, offset:)
    page = Microcms::Articles::FetchService.page(limit:, offset:)
    page.merge(contents: normalize(page.fetch(:contents)))
  end

  def self.find(id)
    return nil if id.nil? || id.empty?

    normalize(Microcms::Articles::FetchService.execute(ids: id)).first
  end

  def self.find_many(ids)
    return [] if ids.empty?

    normalize(Microcms::Articles::FetchService.execute(ids: ids.join(",")))
  end

  def self.for_author(author_id)
    return [] if author_id.nil? || author_id.empty?

    fetch_by_filter("author[equals]#{author_id}")
  end

  def self.fetch_by_filter(filters)
    return [] if filters.nil? || filters.empty?

    normalize(Microcms::Articles::FetchService.execute(filters:))
  end

  def self.normalize(articles)
    articles.map do |article|
      article.merge(content: ArticleContentImageUrlOptimizer.call(article[:content]))
    end
  end
  private_class_method :normalize
end
