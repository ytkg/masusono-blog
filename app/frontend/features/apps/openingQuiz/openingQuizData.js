import { firstSentenceFromHtml } from "@/features/blog/sentenceArticleData"
import { shuffleArticles } from "@/features/blog/sentenceFeedItems"
import { requestJson } from "@/shared/lib/fetchJson"

export const QUESTION_COUNT = 5
export const CHOICE_COUNT = 4

export async function fetchOpeningQuiz(signal) {
  const { authors, articles } = await requestJson("/api/app/opening_quiz", { signal })
  return { authors, articles: prepareQuizArticles(articles, authors) }
}

function normalizedOpening(text) {
  return text.normalize("NFKC").replace(/[\s\u200B-\u200D\uFEFF]+/gu, "")
}

export function prepareQuizArticles(articles, authors) {
  const names = new Map(authors.map(({ id, name }) => [id, normalizedOpening(name)]))
  const seenIds = new Set()
  const seenOpenings = new Set()

  return articles.flatMap((article) => {
    if (!article.id || seenIds.has(article.id) || !names.has(article.authorId)) return []

    const opening = firstSentenceFromHtml(article.content)
    const normalized = normalizedOpening(opening)
    if (!normalized || normalized.includes(names.get(article.authorId)) || seenOpenings.has(normalized)) return []

    seenIds.add(article.id)
    seenOpenings.add(normalized)
    return [{ id: article.id, title: article.title, authorId: article.authorId, opening }]
  })
}

export function drawQuestions(articles, authors) {
  const remaining = new Map(authors.map(({ id }) => [id, []]))
  const counts = new Map(authors.map(({ id }) => [id, 0]))
  for (const article of shuffleArticles(articles)) remaining.get(article.authorId).push(article)

  return Array.from({ length: QUESTION_COUNT }, () => {
    // Favor authors seen less often while keeping repeat appearances possible.
    const candidates = authors
      .filter(({ id }) => remaining.get(id).length)
      .map(({ id }) => ({ id, weight: 1 / (1 + counts.get(id)) ** 2 }))
    let roll = Math.random() * candidates.reduce((sum, { weight }) => sum + weight, 0)
    const { id } = candidates.find(({ weight }) => (roll -= weight) < 0) ?? candidates.at(-1)
    counts.set(id, counts.get(id) + 1)
    const correctAuthor = authors.find((author) => author.id === id)
    const otherAuthors = shuffleArticles(authors.filter((author) => author.id !== id)).slice(0, CHOICE_COUNT - 1)
    return { article: remaining.get(id).pop(), choices: shuffleArticles([correctAuthor, ...otherAuthors]) }
  })
}
