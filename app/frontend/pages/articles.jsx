import { useEffect } from "react"
import ArticlesList from "../features/blog/ArticlesList"
import LoadMoreArticles from "../features/blog/LoadMoreArticles"
import useArticleFeed from "../features/blog/useArticleFeed"
import { ensureUserIdCookie } from "@/shared/lib/userId"
import PageContainer from "../shared/components/PageContainer"
import PageHeading from "../shared/components/PageHeading"
import SeoHead from "../shared/components/SeoHead"

export default function Articles({ articles = [], pagination }) {
  const feed = useArticleFeed(articles, pagination)

  useEffect(() => {
    ensureUserIdCookie()
  }, [])

  return (
    <>
      <SeoHead
        title="記事一覧"
        description="増田とその他！の記事一覧。新しい順に記事を読めます。"
        canonicalPath="/articles"
      />
      <PageContainer id="articles">
        <PageHeading>記事一覧</PageHeading>
        <ArticlesList articles={feed.articles} />
        <LoadMoreArticles {...feed} buffer={400} />
      </PageContainer>
    </>
  )
}
