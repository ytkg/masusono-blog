class Author
  def self.all
    Microcms::Authors::FetchService.execute
  end

  def self.find(id)
    return nil if id.nil? || id.empty?

    Microcms::Authors::FetchService.execute(ids: id).first
  end
end
