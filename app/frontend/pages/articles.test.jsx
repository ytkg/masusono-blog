import { rememberedStates } from "../test/articlePageMocks"
import { act, fireEvent, render, screen, waitFor } from "@testing-library/react"
import { describe, expect, it, vi } from "vitest"
import { requestJson } from "@/shared/lib/fetchJson"
import Articles from "./articles"

describe("Article feed pagination", () => {
  it("下端付近で次のページを取得し、重複記事を除いて追加する", async () => {
    let onIntersect
    vi.stubGlobal(
      "IntersectionObserver",
      class {
        constructor(callback) {
          onIntersect = callback
        }
        observe() {}
        disconnect() {}
      },
    )
    requestJson.mockResolvedValue({ articles: [{ id: "one" }, { id: "two" }], pagination: { nextOffset: null } })
    render(<Articles articles={[{ id: "one" }]} pagination={{ nextOffset: 10 }} />)

    await act(async () => {
      onIntersect([{ isIntersecting: true }])
      onIntersect([{ isIntersecting: true }])
    })

    expect(requestJson).toHaveBeenCalledTimes(1)

    expect(requestJson).toHaveBeenCalledWith(
      "/api/app/articles?offset=10",
      expect.objectContaining({ signal: expect.any(AbortSignal) }),
    )
    expect(screen.getByTestId("articles-list")).toHaveTextContent("articles:2")
    expect(screen.queryByRole("button", { name: "さらに読み込む" })).not.toBeInTheDocument()
  })

  it("通信失敗で既存記事を維持し、同じ位置から再試行できる", async () => {
    requestJson
      .mockRejectedValueOnce(new Error("offline"))
      .mockResolvedValueOnce({ articles: [{ id: "two" }], pagination: { nextOffset: null } })
    render(<Articles articles={[{ id: "one" }]} pagination={{ nextOffset: 10 }} />)

    fireEvent.click(screen.getByRole("button", { name: "さらに読み込む" }))
    await screen.findByText("記事を読み込めませんでした。")
    expect(screen.getByTestId("articles-list")).toHaveTextContent("articles:1")
    fireEvent.click(screen.getByRole("button", { name: "再試行" }))
    await waitFor(() => expect(screen.getByTestId("articles-list")).toHaveTextContent("articles:2"))
    expect(requestJson.mock.calls.map(([url]) => url)).toEqual([
      "/api/app/articles?offset=10",
      "/api/app/articles?offset=10",
    ])
  })

  it("フィードの読み込み済み記事と次の位置を履歴から復元する", async () => {
    requestJson.mockResolvedValue({ articles: [{ id: "two" }], pagination: { nextOffset: 20 } })
    const page = render(<Articles articles={[{ id: "one" }]} pagination={{ nextOffset: 10 }} />)
    fireEvent.click(screen.getByRole("button", { name: "さらに読み込む" }))
    await waitFor(() => expect(screen.getByTestId("articles-list")).toHaveTextContent("articles:2"))
    page.unmount()
    render(<Articles articles={[{ id: "one" }]} pagination={{ nextOffset: 10 }} />)
    expect(screen.getByTestId("articles-list")).toHaveTextContent("articles:2")
    expect(requestJson).toHaveBeenCalledTimes(1)
    fireEvent.click(screen.getByRole("button", { name: "さらに読み込む" }))
    await waitFor(() => expect(requestJson.mock.calls[1][0]).toBe("/api/app/articles?offset=20"))
  })

  it("連続した下端検知でも同時リクエストを作らず、離脱すると中断する", () => {
    requestJson.mockReturnValue(new Promise(() => {}))
    const page = render(<Articles articles={[{ id: "one" }]} pagination={{ nextOffset: 10 }} />)
    fireEvent.click(screen.getByRole("button", { name: "さらに読み込む" }))
    expect(screen.getByText("記事を読み込んでいます…")).toBeInTheDocument()
    expect(screen.getByRole("button", { name: "さらに読み込む" })).toBeDisabled()
    fireEvent.click(screen.getByRole("button", { name: "さらに読み込む" }))
    expect(requestJson).toHaveBeenCalledOnce()
    const signal = requestJson.mock.calls[0][1].signal
    page.unmount()
    expect(signal.aborted).toBe(true)
    expect(requestJson).toHaveBeenCalledTimes(1)
  })

  it("離脱前のフィード応答を無視し、別ページの履歴を汚さず同じ位置から再取得する", async () => {
    const oldRequest = Promise.withResolvers()
    requestJson.mockReturnValueOnce(oldRequest.promise)
    const page = render(<Articles articles={[{ id: "one" }]} pagination={{ nextOffset: 10 }} />)
    fireEvent.click(screen.getByRole("button", { name: "さらに読み込む" }))
    const signal = requestJson.mock.calls[0][1].signal
    page.unmount()
    expect(signal.aborted).toBe(true)
    const otherPage = { page: { url: "/about", rememberedState: { other: "preserved" } } }
    window.history.replaceState(otherPage, "")
    try {
      await act(async () => oldRequest.resolve({ articles: [{ id: "stale" }], pagination: { nextOffset: null } }))
      expect(window.history.state).toEqual(otherPage)
      expect(rememberedStates.has("home-articles")).toBe(false)
      requestJson.mockResolvedValueOnce({ articles: [{ id: "two" }], pagination: { nextOffset: null } })
      render(<Articles articles={[{ id: "one" }]} pagination={{ nextOffset: 10 }} />)
      fireEvent.click(screen.getByRole("button", { name: "さらに読み込む" }))
      await waitFor(() => expect(screen.getByTestId("articles-list")).toHaveTextContent("articles:2"))
      expect(requestJson.mock.calls.map(([url]) => url)).toEqual([
        "/api/app/articles?offset=10",
        "/api/app/articles?offset=10",
      ])
      expect(rememberedStates.get("home-articles")).toEqual({
        articles: [{ id: "one" }, { id: "two" }],
        nextOffset: null,
      })
    } finally {
      window.history.replaceState(null, "")
    }
  })

  it.each(["SecurityError", "QuotaExceededError"])(
    "履歴保存が%sで失敗しても記事と取得位置を更新し、次のページへ進める",
    async (name) => {
      requestJson
        .mockResolvedValueOnce({ articles: [{ id: "two" }], pagination: { nextOffset: 20 } })
        .mockResolvedValueOnce({ articles: [{ id: "three" }], pagination: { nextOffset: null } })
      render(<Articles articles={[{ id: "one" }]} pagination={{ nextOffset: 10 }} />)
      const originalHistory = window.history.state
      window.history.replaceState({ page: { rememberedState: {} } }, "")
      const replace = vi.spyOn(window.history, "replaceState").mockImplementation(() => {
        throw new DOMException("history unavailable", name)
      })
      try {
        fireEvent.click(screen.getByRole("button", { name: "さらに読み込む" }))
        await waitFor(() => expect(screen.getByTestId("articles-list")).toHaveTextContent("articles:2"))
        expect(screen.queryByText("記事を読み込めませんでした。")).not.toBeInTheDocument()
        fireEvent.click(screen.getByRole("button", { name: "さらに読み込む" }))
        await waitFor(() => expect(screen.getByTestId("articles-list")).toHaveTextContent("articles:3"))
        expect(requestJson.mock.calls.map(([url]) => url)).toEqual([
          "/api/app/articles?offset=10",
          "/api/app/articles?offset=20",
        ])
      } finally {
        replace.mockRestore()
        window.history.replaceState(originalHistory, "")
      }
    },
  )
})
