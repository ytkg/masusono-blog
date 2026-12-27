module Api
  module App
    class ArticlesIndexUsecase
      def self.call(offset: 0)
        { json: Articles::PageQuery.call(offset:) }
      end
    end
  end
end
