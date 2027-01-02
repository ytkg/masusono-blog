import { act, fireEvent, render, screen, within } from "@testing-library/react"
import { afterEach, expect, it, vi } from "vitest"
import OpeningQuizApp from "./OpeningQuizApp"

afterEach(() => vi.unstubAllGlobals())

it("ページを離れると読み込み中の出題データ取得を中止する", async () => {
  vi.stubGlobal(
    "fetch",
    vi.fn(
      (_url, { signal }) =>
        new Promise((_resolve, reject) => {
          signal.addEventListener("abort", () => reject(new DOMException("Aborted", "AbortError")), { once: true })
        }),
    ),
  )
  const { unmount } = render(<OpeningQuizApp />)
  fireEvent.click(screen.getByRole("button", { name: "これって誰の書き出し？を開く" }))
  expect(fetch).toHaveBeenCalledOnce()
  const [url, { signal }] = fetch.mock.calls[0]
  expect(url).toBe("/api/app/opening_quiz")
  expect(signal.aborted).toBe(false)

  unmount()

  expect(signal.aborted).toBe(true)
  await act(async () => {})
})

it("5問に回答して正誤と記事へのリンクを確認し、結果から再挑戦する", async () => {
  const authors = ["甲", "乙", "丙", "丁"].map((name, n) => ({ id: String(n), name }))
  const articles = Array.from({ length: 5 }, (_, n) => ({
    id: String(n),
    authorId: String(n % 4),
    title: `記事${n}`,
    content: `<p>問題番号${n}の書き出し。</p>`,
  }))
  vi.stubGlobal(
    "fetch",
    vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ authors, articles }),
    }),
  )
  render(<OpeningQuizApp />)
  fireEvent.click(screen.getByRole("button", { name: "これって誰の書き出し？を開く" }))
  fireEvent.click(await screen.findByRole("button", { name: "はじめる" }, { timeout: 2500 }))
  for (let index = 0; index < 5; index++) {
    expect(screen.getByRole("heading", { name: `第 ${index + 1} 問 / 5` })).toBeInTheDocument()
    const n = Number(document.querySelector("blockquote").textContent.match(/問題番号(\d)/)[1])
    const correct = authors[n % 4].name
    const wrong = authors[(n + 1) % 4].name
    const answer = index === 0 ? wrong : correct
    fireEvent.click(screen.getByRole("button", { name: answer }))
    const result = screen.getByRole("status")
    expect(within(result).getByText(index === 0 ? "不正解" : "正解", { exact: true })).toBeInTheDocument()
    expect(result).toHaveTextContent(correct)
    if (index === 0) {
      fireEvent.click(screen.getByRole("button", { name: correct }))
      expect(within(result).getByText("不正解", { exact: true })).toBeInTheDocument()
    }
    expect(screen.getByRole("link", { name: "記事を読む ↗" })).toHaveAttribute("href", `/articles/${n}`)
    fireEvent.click(screen.getByRole("button", { name: index === 4 ? "結果を見る" : "次の問題 →" }))
  }
  expect(screen.getByRole("heading", { name: "5問中 4問正解" })).toBeInTheDocument()
  for (const article of articles) {
    expect(screen.getByRole("link", { name: `${article.title} ↗` })).toHaveAttribute("href", `/articles/${article.id}`)
  }
  fireEvent.click(screen.getByRole("button", { name: "もう一度" }))
  expect(screen.getByRole("heading", { name: "第 1 問 / 5" })).toBeInTheDocument()
  fireEvent.click(screen.getByRole("button", { name: "閉じる" }))
  expect(fetch.mock.calls[0][1].signal.aborted).toBe(true)
})
