class Author
  def self.all
    Microcms::Authors::FetchService.call
  end

  def self.find(id)
    return nil if id.nil? || id.empty?

    Microcms::Authors::FetchService.call(ids: id).first
  end
end
