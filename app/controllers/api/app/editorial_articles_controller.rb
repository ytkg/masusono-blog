module Api
  module App
    class EditorialArticlesController < ApiController
      def index
        render_json_result(EditorialArticlesUsecase.call)
      end
    end
  end
end
