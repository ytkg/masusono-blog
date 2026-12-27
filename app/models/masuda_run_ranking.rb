class MasudaRunRanking
  def self.all(limit: nil)
    Microcms::MasudaRun::FetchRankingsService.call(limit: limit)
  end

  def self.total_count
    Microcms::MasudaRun::FetchRankingsService.fetch_total_count
  end
end
