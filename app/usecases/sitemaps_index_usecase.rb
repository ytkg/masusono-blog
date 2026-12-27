class SitemapsIndexUsecase
  CONTENT_TYPE = "application/xml; charset=utf-8".freeze
  BASE_URL = "https://masusono.com".freeze
  BLOG_ENTRY = Sitemap::EntriesBuilder::BLOG_ENTRY
  STATIC_ENTRIES = Sitemap::EntriesBuilder::STATIC_ENTRIES

  def self.call
    {
      body: build_sitemap_xml(articles: Article.all, authors: Author.all),
      content_type: CONTENT_TYPE
    }
  end

  def self.build_sitemap_xml(articles:, authors:)
    entries = Sitemap::EntriesBuilder.call(articles:, authors:, base_url: BASE_URL)
    Sitemap::XmlBuilder.call(entries)
  end
  private_class_method :build_sitemap_xml
end
