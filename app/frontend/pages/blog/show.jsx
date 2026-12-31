import { truncateText } from "../../shared/lib/truncateText"
import { extractTextFromHtml } from "../../features/blog/articleHtmlText"
import PageContainer from "../../shared/components/PageContainer"
import ArticleCard from "../../features/blog/ArticleCard"
import SeoHead from "../../shared/components/SeoHead"

function extractMetaDescription(content) {
  const plainText = extractTextFromHtml(content)

  return plainText ? `${truncateText(plainText, 120)}${plainText.length > 120 ? "…" : ""}` : undefined
}

export default function BlogDetail({ article = null, relatedArticles = [], yearAgoArticles = [], ogpImagePath }) {
  const metaDescription = extractMetaDescription(article?.content)
  const canonical = article?.id ? `/articles/${article.id}` : "/"
  const authorUrl = article?.authorId ? `https://masusono.com/authors/${article.authorId}` : undefined
  const structuredData =
    article?.id && article.title
      ? {
          "@type": "BlogPosting",
          headline: article.title,
          description: metaDescription,
          datePublished: /^\d{4}\/\d{2}\/\d{2}$/.test(article.publishedDate)
            ? article.publishedDate.replaceAll("/", "-")
            : undefined,
          author: article.author
            ? {
                "@type": "Person",
                name: article.author,
                url: authorUrl,
                "@id": authorUrl ? `${authorUrl}#person` : undefined,
              }
            : undefined,
          inLanguage: "ja",
        }
      : undefined

  return (
    <>
      <SeoHead
        title={article?.title ?? "ブログ記事"}
        description={metaDescription}
        canonicalPath={canonical}
        ogType="article"
        structuredData={structuredData}
        imagePath={ogpImagePath}
        imageAlt={`増田とその他！：${article?.title ?? "ブログ記事"}`}
      />

      <PageContainer component="article">
        <ArticleCard
          article={article ?? undefined}
          mode="detail"
          relatedArticles={relatedArticles}
          yearAgoArticles={yearAgoArticles}
        />
      </PageContainer>
    </>
  )
}
