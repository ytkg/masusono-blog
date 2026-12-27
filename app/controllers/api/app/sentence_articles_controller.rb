module Api
  module App
    class SentenceArticlesController < ApiController
      def index
        render_json_result(SentenceArticlesIndexUsecase.call)
      end
    end
  end
end
