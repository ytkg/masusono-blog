require "rails_helper"

RSpec.describe "Web routes", type: :routing do
  it "/upをrails/health#showへルーティングする" do
    expect(get: "/up").to route_to("rails/health#show")
  end

  it "/をhome#indexへルーティングする" do
    expect(get: "/").to route_to("home#index")
  end

  it "未定義のHTMLページを公開404へルーティングする" do
    expect(get: "/missing-page").to route_to("errors#not_found", unmatched: "missing-page")
  end

  it "/searchをsearch#indexへルーティングする" do
    expect(get: "/search").to route_to("search#index")
  end

  it "/numbersをnumbers#indexへルーティングする" do
    expect(get: "/numbers").to route_to("numbers#index")
  end

  it "/authors/:author_idをauthors#showへルーティングする" do
    expect(get: "/authors/9wgrey2lh3").to route_to("authors#show", author_id: "9wgrey2lh3")
  end

  it "/articlesをarticles#indexへルーティングする" do
    expect(get: "/articles").to route_to("articles#index")
  end

  it "/articles/:article_idをarticles#showへルーティングする" do
    expect(get: "/articles/article-1").to route_to("articles#show", article_id: "article-1")
  end

  it "/api/app/masuda_run/rankings.jsonをapi/app/masuda_run/rankings#indexへルーティングする" do
    expect(get: "/api/app/masuda_run/rankings.json").to route_to("api/app/masuda_run/rankings#index", format: "json")
  end

  it "POST /api/app/masuda_run/rankings.jsonをapi/app/masuda_run/rankings#createへルーティングする" do
    expect(post: "/api/app/masuda_run/rankings.json").to route_to("api/app/masuda_run/rankings#create", format: "json")
  end

  it "GET /api/app/users/:user_id.jsonをapi/app/users#showへルーティングする" do
    expect(get: "/api/app/users/cookie-user.json").to route_to("api/app/users#show", user_id: "cookie-user", format: "json")
  end

  it "POST /api/app/users.jsonをapi/app/users#createへルーティングする" do
    expect(post: "/api/app/users.json").to route_to("api/app/users#create", format: "json")
  end

  it "GET /api/app/web_push/vapid_key.jsonをapi/app/web_push/vapid_keys#showへルーティングする" do
    expect(get: "/api/app/web_push/vapid_key.json").to route_to("api/app/web_push/vapid_keys#show", format: "json")
  end

  it "POST /api/app/web_push/subscription.jsonをapi/app/web_push/subscriptions#createへルーティングする" do
    expect(post: "/api/app/web_push/subscription.json").to route_to("api/app/web_push/subscriptions#create", format: "json")
  end

  it "DELETE /api/app/web_push/subscription.jsonをapi/app/web_push/subscriptions#destroyへルーティングする" do
    expect(delete: "/api/app/web_push/subscription.json").to route_to("api/app/web_push/subscriptions#destroy", format: "json")
  end

  it "/sitemap.xmlをsitemaps#indexへルーティングする" do
    expect(get: "/sitemap.xml").to route_to("sitemaps#index")
  end

  it "/feed.xmlをfeeds#showへルーティングする" do
    expect(get: "/feed.xml").to route_to("feeds#show")
  end
end
