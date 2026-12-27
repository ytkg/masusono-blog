module Numbers
  class ArticleMetric
    def self.character_count(article)
      Articles::CharacterCounter.call(article[:content])
    end
  end
end
