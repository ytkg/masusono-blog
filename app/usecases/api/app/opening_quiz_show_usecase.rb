module Api
  module App
    class OpeningQuizShowUsecase
      include AuthorNameExtractor

      def self.call
        new.call
      end

      def call
        authors = Author.all.filter_map do |author|
          author.slice(:id, :name) if author[:id].present? && author[:name].present?
        end
        author_ids = authors.pluck(:id).to_set
        articles = Article.all.filter_map do |article|
          author_id = extract_author_id(article[:author])
          next unless article[:id].present? && author_ids.include?(author_id) && article[:title].present?

          { id: article[:id], title: article[:title], authorId: author_id, content: article[:content].to_s }
        end

        { json: { authors:, articles: } }
      end
    end
  end
end
