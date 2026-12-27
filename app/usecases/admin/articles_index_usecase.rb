module Admin
  class ArticlesIndexUsecase
    def self.call(query:, status:, page:)
      { props: Microcms::Articles::FetchManagedService.call(query:, status:, page:) }
    end
  end
end
