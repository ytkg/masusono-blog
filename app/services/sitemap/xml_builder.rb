module Sitemap
  class XmlBuilder
    include XmlEscaper
    include XmlDateFormatter

    def self.call(entries)
      new(entries).call
    end

    def initialize(entries)
      @entries = entries
    end

    def call
      lines = [
        '<?xml version="1.0" encoding="UTF-8"?>',
        '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">'
      ]

      entries.each { |entry| lines.concat(entry_lines(entry)) }

      lines << "</urlset>"
      "#{lines.join("\n")}\n"
    end

    private

    attr_reader :entries

    def entry_lines(entry)
      lines = [
        "  <url>",
        "    <loc>#{escape_xml(entry[:loc])}</loc>"
      ]
      lastmod = format_xml_date(entry[:lastmod], &:iso8601)
      lines << "    <lastmod>#{escape_xml(lastmod)}</lastmod>" if lastmod
      lines << "    <changefreq>#{escape_xml(entry[:changefreq])}</changefreq>" if entry[:changefreq]
      lines << "    <priority>#{format('%.1f', entry[:priority])}</priority>" if entry[:priority] != nil
      lines << "  </url>"
      lines
    end
  end
end
