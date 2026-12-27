module Api
  module App
    class EditorialArticlesIndexUsecase
      def self.call
        { json: Editorial::ArticlesBuilder.call }
      end
    end
  end
end
