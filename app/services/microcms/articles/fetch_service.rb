module Microcms
  module Articles
    class FetchService < FetchContentsService
      ENDPOINT = "https://masusono.microcms.io/api/v1/articles".freeze
    end
  end
end
