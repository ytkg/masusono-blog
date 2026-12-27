class Author
  def self.all
    Microcms::FetchAuthorsService.call
  end

  def self.find(id)
    return nil if id.nil? || id.empty?

    Microcms::FetchAuthorsService.call(ids: id).first
  end
end
