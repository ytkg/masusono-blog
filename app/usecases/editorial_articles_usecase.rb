class EditorialArticlesUsecase
  def self.call
    { json: EditorialArticlesBuilder.call }
  end
end
