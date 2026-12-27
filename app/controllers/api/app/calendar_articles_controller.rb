module Api
  module App
    class CalendarArticlesController < ApiController
      def index
        render_json_result(CalendarArticlesIndexUsecase.call)
      end
    end
  end
end
