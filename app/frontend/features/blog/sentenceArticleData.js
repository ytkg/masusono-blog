import { truncateText } from "@/shared/lib/truncateText"
import { extractHtmlText } from "./articleHtmlText"

const SENTENCE_END_PATTERN = /[。！？!?]+[」』）)］\]｝}”’】〕〉》〙〗〟'"]*|\n/g

const SENTENCE_CLOSING_MARK_PATTERN = /[」』）)］\]｝}”’】〕〉》〙〗〟'"]$/
const SENTENCE_CONTINUATION_PATTERN = /^[ぁ-んァ-ヶー一-龠々〆ヵヶA-Za-z0-9]/

export function firstSentenceFromHtml(html = "") {
  const text = extractHtmlText(html)
    .replace(/[ \t\f\v]+/g, " ")
    .replace(/\n{2,}/g, "\n")
    .trim()
  const match = firstSentenceBoundary(text)

  if (match) return text.slice(0, match.index + match[0].length).trim()
  return truncateText(text, 80)
}

function firstSentenceBoundary(text) {
  const quotedRanges = [...text.matchAll(/「[^」\n]*」|『[^』\n]*』|（[^）\n]*）|\([^\n)]*\)/g)]
  for (const candidate of text.matchAll(SENTENCE_END_PATTERN)) {
    const end = candidate[0]
    const endIndex = candidate.index + end.length
    const nextText = text.slice(endIndex)
    const nextCharacter = nextText[0] || ""
    if (quotedRanges.some((quote) => quote.index < candidate.index && endIndex < quote.index + quote[0].length))
      continue
    if (
      /[！!]$/.test(end) &&
      text.slice(0, endIndex).endsWith("増田とその他！") &&
      /^[はがのをにでともへ]/.test(nextText)
    )
      continue
    if (/[？?]$/.test(end) && /^(って|[くぐ]らい)/.test(nextText)) continue
    const hasClosingMark = SENTENCE_CLOSING_MARK_PATTERN.test(end)

    if (end === "\n" || !hasClosingMark || !SENTENCE_CONTINUATION_PATTERN.test(nextCharacter)) {
      return candidate
    }
  }
}

export function prepareSentenceArticles(articles) {
  return articles
    .map((article) => ({ ...article, sentence: firstSentenceFromHtml(article.content) }))
    .filter((article) => article.id && article.sentence)
}
