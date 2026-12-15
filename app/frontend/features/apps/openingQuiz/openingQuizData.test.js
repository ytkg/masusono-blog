import { describe, expect, it, vi } from "vitest"
import { drawQuestions, prepareQuizArticles } from "./openingQuizData"

const authors = [
  { id: "a", name: "増田" },
  { id: "b", name: "その他1" },
  { id: "c", name: "その他2" },
  { id: "d", name: "その他3" },
  { id: "e", name: "その他4" },
]

describe("prepareQuizArticles", () => {
  it("uses visible first sentences and excludes repeated openings, empty text and author clues", () => {
    const articles = [
      { id: "1", title: "散歩", authorId: "a", content: "<p hidden>隠す。</p><p>駅を出た。次の文。</p>" },
      { id: "2", authorId: "b", content: "<strong>駅を出た。</strong>" },
      { id: "3", authorId: "a", content: '<img alt="写真" src="photo.png">' },
      { id: "4", authorId: "b", content: "その他１です。" },
      { id: "5", authorId: "unknown", content: "もうすぐ春だ。" },
      { id: "6", title: "空", authorId: "b", content: "<p>朝から青空<br>雲が見えた。</p>" },
    ]
    expect(prepareQuizArticles(articles, authors)).toEqual([
      { id: "1", title: "散歩", authorId: "a", opening: "駅を出た。" },
      { id: "6", title: "空", authorId: "b", opening: "朝から青空" },
    ])
  })
})

describe("drawQuestions", () => {
  it("draws five distinct articles and permits an author to appear more than once", () => {
    const random = vi.spyOn(Math, "random").mockReturnValue(0)
    try {
      const articles = Array.from({ length: 6 }, (_, index) => ({ id: String(index), authorId: index < 4 ? "a" : "b" }))
      const questions = drawQuestions(articles, authors)
      expect(new Set(questions.map(({ article }) => article.id)).size).toBe(5)
      expect(questions.map(({ article }) => article.authorId)).toEqual(["a", "a", "a", "a", "b"])
      for (const { article, choices } of questions) {
        const choiceIds = choices.map(({ id }) => id)
        expect(new Set(choiceIds).size).toBe(4)
        expect(choiceIds).toContain(article.authorId)
        expect(choices.every((author) => authors.includes(author))).toBe(true)
      }
      expect(questions[0].choices.map(({ id }) => id)).toEqual(["c", "d", "e", "a"])
    } finally {
      random.mockRestore()
    }
  })
})
