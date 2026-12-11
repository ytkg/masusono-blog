Rails.application.routes.draw do
  # Define your application routes per the DSL in https://guides.rubyonrails.org/routing.html

  # Reveal health status on /up that returns 200 if the app boots with no exceptions, otherwise 500.
  # Can be used by load balancers and uptime monitors to verify that the app is live.
  get "up", to: "rails/health#show", as: :rails_health_check

  constraints subdomain: "dashboard" do
    scope module: :dashboard, as: :dashboard do
      root "home#index"
    end
  end

  constraints ->(request) { request.subdomain != "dashboard" } do
    root "home#index"
    get "about", to: "about#index"
    get "others", to: "others#index"
    get "search", to: "search#index"
    get "authors", to: "authors#index"
    get "zukan", to: redirect("/authors")
    get "numbers", to: "numbers#index"
    get "authors/:author_id", to: "authors#show"
    get "articles/:article_id/ogp/:version.png", to: "article_images#show", as: :article_image
    get "articles/:article_id", to: "blog#show"
    get "blog", to: "blog#index"
    scope "/api/app/management", module: :admin do
      resource :session, only: %i[show create], defaults: { format: :json }
      resources :media, only: %i[index create], defaults: { format: :json }
      resources :articles, only: :index, defaults: { format: :json }
    end
    namespace :webhooks do
      namespace :microcms do
        resources :articles, only: :create
      end
    end
    constraints(lambda { |request| request.path_parameters[:article_id] != "365" }) do
      get "blog/:article_id", to: redirect("/articles/%{article_id}")
    end
    namespace :api do
      namespace :app do
        resources :articles, only: :index, defaults: { format: :json }
        resources :sentence_articles, only: :index, defaults: { format: :json }
        get "bookshelf", to: "bookshelf#index"
        get "bookshelf/:isbn/cover", to: "bookshelf#cover"
        resources :calendar_articles, only: :index, defaults: { format: :json }
        resources :navigation_failures, only: :create, defaults: { format: :json }
        resource :analytics, only: :show, controller: "analytics", defaults: { format: :json }
        resources :users, only: %i[show create], param: :user_id, defaults: { format: :json }

        namespace :web_push do
          resource :vapid_key, only: :show, controller: "vapid_keys", defaults: { format: :json }
          resource :subscription, only: %i[show create destroy], controller: "subscriptions", defaults: { format: :json }
        end

        namespace :masuda_tataki do
          resources :points, only: :create, defaults: { format: :json }
        end

        namespace :masuda_run do
          resources :rankings, only: %i[index create]
        end
      end
    end

    get "sitemap.xml", to: "sitemaps#index"
    get "feed.xml", to: "feeds#show"
  end

  # Defines the root path route ("/")
  # root "posts#index"
end
