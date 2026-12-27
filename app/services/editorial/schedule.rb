module Editorial
  class Schedule
    def self.call(today: Time.zone.today, editions: Rails.application.config_for(:editorial_home).fetch(:editions))
      schedule = editions.map do |edition|
        week_start = parse_date(edition.fetch(:week_start))
        published_on = parse_date(edition.fetch(:published_on))
        period = published_on...(week_start + 7)
        validate_edition!(edition, week_start, period)
        [ period, edition ]
      end

      schedule.sort_by { |period, _| period.begin }.each_cons(2) do |(previous, _), (current, _)|
        raise ArgumentError, "Editorial periods overlap on #{current.begin}" if previous.cover?(current.begin)
      end

      schedule.find { |period, _| period.cover?(today) }&.last
    end

    def self.parse_date(value)
      unless value.is_a?(String) && value.match?(/\A\d{4}-\d{2}-\d{2}\z/)
        raise ArgumentError, "Editorial dates must use YYYY-MM-DD"
      end

      Date.iso8601(value)
    end
    private_class_method :parse_date

    def self.validate_edition!(edition, week_start, period)
      unless week_start.monday? && period.begin >= week_start && period.begin < period.end
        raise ArgumentError, "Invalid editorial period for #{week_start}"
      end

      unless edition.values_at(:theme, :introduction).all? { |value| value.is_a?(String) && value.present? }
        raise ArgumentError, "Editorial theme and introduction are required for #{week_start}"
      end

      ids = edition.fetch(:article_ids)
      unless ids.is_a?(Array) && ids.size >= 2 && ids.uniq == ids && ids.all? { |id| id.is_a?(String) && id.present? }
        raise ArgumentError, "At least two distinct editorial article IDs are required for #{week_start}"
      end
    end
    private_class_method :validate_edition!
  end
end
