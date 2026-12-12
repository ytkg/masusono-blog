class ErrorsController < ApplicationController
  def not_found
    render_inertia_result(NotFoundUsecase.call, component: "errors/not_found", status: :not_found)
  end
end
