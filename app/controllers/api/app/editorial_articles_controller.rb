module Api
  module App
    class EditorialArticlesController < ApiController
      def index
        render_json_result(EditorialArticlesIndexUsecase.call)
      end
    end
  end
end
