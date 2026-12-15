module Api
  module App
    class OpeningQuizController < ApiController
      def show
        render_json_result(OpeningQuizUsecase.call)
      end
    end
  end
end
