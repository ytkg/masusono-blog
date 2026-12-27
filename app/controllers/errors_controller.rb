class ErrorsController < ApplicationController
  def not_found
    render_inertia_result(ErrorsNotFoundUsecase.call, component: "errors/not_found", status: :not_found)
  end
end
