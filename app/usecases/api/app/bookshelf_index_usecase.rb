module Api
  module App
    class BookshelfIndexUsecase
      def self.call
        { json: Bookshelf::Catalog.call }
      end
    end
  end
end
