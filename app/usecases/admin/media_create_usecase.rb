module Admin
  class MediaCreateUsecase
    def self.call(file:)
      { json: { media: Microcms::Media::UploadService.call(file:) } }
    end
  end
end
