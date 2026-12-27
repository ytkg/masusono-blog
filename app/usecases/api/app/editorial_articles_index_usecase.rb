module Api
  module App
    class EditorialArticlesIndexUsecase
      def self.call
        { json: EditorialArticlesBuilder.call }
      end
    end
  end
end
