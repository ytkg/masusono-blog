module Api
  module App
    class OpeningQuizController < ApiController
      def show
        render_json_result(OpeningQuizShowUsecase.call)
      end
    end
  end
end
