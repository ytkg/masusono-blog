module Admin
  class MediaController < BaseController
    def index
      result = MediaIndexUsecase.call(query: params[:q].to_s.strip, page: params[:page].presence || 1, cursor: params[:token])

      render json: result.fetch(:props)
    rescue ArgumentError
      render_admin_error(status: :bad_request, code: "invalid_request", message: "検索条件が正しくありません。")
    rescue Microcms::Media::FetchService::FetchError
      render_admin_error(status: :bad_gateway, code: "media_unavailable", message: "メディアを取得できません。時間をおいて再度お試しください。")
    end

    def create
      result = MediaCreateUsecase.call(file: params[:file])

      render json: result.fetch(:json), status: :created
    rescue Microcms::Media::UploadService::ValidationError => error
      render_admin_error(status: :unprocessable_content, code: error.code, message: error.message)
    rescue Microcms::Media::UploadService::UploadError
      render_admin_error(status: :bad_gateway, code: "media_upload_failed", message: "画像をアップロードできませんでした。時間をおいて再度お試しください。")
    end
  end
end
