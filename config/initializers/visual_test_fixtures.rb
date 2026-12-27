if Rails.env.development? && ENV["VISUAL_TEST"] == "1"
  require Rails.root.join("test/visual/fixtures")

  Rails.application.config.to_prepare do
    Editorial::Schedule.singleton_class.prepend(VisualTestFixtures::Editorial)
    Article.singleton_class.prepend(VisualTestFixtures::Articles)
    Author.singleton_class.prepend(VisualTestFixtures::Authors)
    Numbers::MetricsQuery.singleton_class.prepend(VisualTestFixtures::Numbers)
    Api::App::MasudaRun::RankingsIndexUsecase.singleton_class.prepend(VisualTestFixtures::Rankings)
    Admin::AuthClient.prepend(VisualTestFixtures::AdminAuth)
    Admin::MediaIndexUsecase.singleton_class.prepend(VisualTestFixtures::AdminMedia)
  end
end
