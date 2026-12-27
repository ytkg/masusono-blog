module Articles
  class PayloadBuilder
    include AuthorNameExtractor

    READING_CHARS_PER_MINUTE = 400
    READING_TIME_STEPS_PER_MINUTE = 2

    def self.call(article:)
      new(article:).call
    end

    def self.collection(articles)
      articles.map { |article| call(article:) }
    end

    def initialize(article:)
      @article = article
    end

    def call
      character_count = CharacterCounter.call(article[:content])

      {
        id: article[:id],
        title: article[:title],
        publishedDate: DateDisplayFormatter.format(article[:publishedAt]),
        content: article[:content],
        tags: article[:tags],
        characterCount: character_count,
        readingTimeMinutes: reading_time_minutes(character_count),
        author: extract_author_name(article[:author]),
        authorId: extract_author_id(article[:author]),
        authorImageUrl: extract_author_image_url(article[:author])
      }
    end

    private

    attr_reader :article

    def reading_time_minutes(character_count)
      return 0 unless character_count.positive?

      (character_count.to_f / READING_CHARS_PER_MINUTE * READING_TIME_STEPS_PER_MINUTE).ceil / READING_TIME_STEPS_PER_MINUTE.to_f
    end
  end
end
