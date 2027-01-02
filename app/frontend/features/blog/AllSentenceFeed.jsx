import ArticleFeedStatus from "./ArticleFeedStatus"
import useRememberedFeed from "./useRememberedFeed"
import { fetchSentenceArticles } from "./feedRequests"
import SentenceFeed from "./SentenceFeed"

export default function AllSentenceFeed() {
  const { data: articles, failed, retry, loadRef } = useRememberedFeed("home-sentence-articles", fetchSentenceArticles)

  if (articles !== null) return <SentenceFeed articles={articles} hasMore={false} />

  return <ArticleFeedStatus loadRef={loadRef} failed={failed} retry={retry} />
}
