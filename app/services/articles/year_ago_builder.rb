module Articles
  class YearAgoBuilder
    JST_OFFSET = "+09:00".freeze

    def self.call(article:)
      date = published_time(article[:publishedAt])&.to_date
      articles_for_previous_year(date, excluding_id: article[:id]).map do |candidate|
        candidate.slice(:id, :title)
      end
    end

    def self.articles_for_previous_year(date, excluding_id:)
      return [] unless date
      return [] if date.month == 2 && date.day == 29

      target = Date.new(date.year - 1, date.month, date.day)
      Article.fetch_by_filter(date_filters(target))
             .uniq { |candidate| candidate[:id] }
             .filter_map { |candidate| candidate_match(candidate, target:, excluding_id:) }
             .sort_by { |candidate, time| [ -time, candidate[:id] ] }
             .map(&:first)
    rescue Microcms::FetchContentsService::FetchError, Faraday::Error, JSON::ParserError => error
      Rails.logger.warn("Year ago articles fetch failed: #{error.class.name}")
      []
    end
    private_class_method :articles_for_previous_year

    def self.candidate_match(candidate, target:, excluding_id:)
      return if candidate[:id].blank? || candidate[:id] == excluding_id

      time = published_time(candidate[:publishedAt])
      return unless time&.to_date == target

      [ candidate, time.to_f ]
    end
    private_class_method :candidate_match

    def self.date_filters(target)
      start_time = Time.new(target.year, target.month, target.day, 0, 0, 0, JST_OFFSET).utc
      # microCMS's greater_than is exclusive; include midnight with a millisecond margin.
      "publishedAt[greater_than]#{(start_time - Rational(1, 1000)).iso8601(3)}" \
        "[and]publishedAt[less_than]#{(start_time + 1.day).iso8601(3)}"
    end
    private_class_method :date_filters

    def self.published_time(value)
      return if value.blank?

      CalendarDateValidator.validate!(value)
      Time.iso8601(value).getlocal(JST_OFFSET)
    rescue ArgumentError, TypeError
      nil
    end
    private_class_method :published_time
  end
end
