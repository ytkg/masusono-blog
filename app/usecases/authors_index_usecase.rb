class AuthorsIndexUsecase
  def self.call
    {
      props: {
        authors: Author.all.filter_map { |author| Authors::PayloadBuilder.call(author:) }
      }
    }
  end
end
