class ArticlesController < ApplicationController
  def index
    render_inertia_result(ArticlesIndexUsecase.call, component: "articles")
  end

  def show
    result = ArticleShowUsecase.call(article_id: params[:article_id])

    return render_inertia_not_found if result.fetch(:props).fetch(:article).nil?

    render_inertia_result(result, component: "blog/show")
  end
end
