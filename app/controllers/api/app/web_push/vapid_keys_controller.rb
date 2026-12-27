module Api
  module App
    module WebPush
      class VapidKeysController < ApiController
        def show
          render_json_result(VapidKeysShowUsecase.call)
        end
      end
    end
  end
end
