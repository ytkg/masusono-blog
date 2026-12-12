import { rememberedStates } from "../test/articlePageMocks"
import { act, fireEvent, render, screen, waitFor } from "@testing-library/react"
import { beforeEach, describe, expect, it, vi } from "vitest"
import { requestJson } from "@/shared/lib/fetchJson"
import Home from "./home"

vi.mock("../features/blog/SentenceFeed", () => ({
  default: ({ articles, hasMore }) => (
    <div data-testid="sentence-feed" data-has-more={String(hasMore)}>
      articles:{articles.length}
    </div>
  ),
}))

function openCalendar() {
  fireEvent.click(screen.getByRole("tab", { name: "こよみ" }))
}

describe("Home page", () => {
  beforeEach(() => {
    requestJson.mockResolvedValue({ groups: [] })
  })

  it("今月を最初から表示し、日付選択と月変更ができる", async () => {
    vi.setSystemTime(new Date("2026-01-01T00:00:00+09:00"))
    requestJson.mockResolvedValue({
      groups: [
        { monthDay: "01/01", articles: [{ id: "new" }, { id: "old" }] },
        { monthDay: "02/29", articles: [{ id: "leap" }] },
      ],
    })
    render(<Home articles={[]} />)
    openCalendar()
    const first = await screen.findByRole("button", { name: "1月1日、記事2件" })
    expect(first).toHaveAttribute("aria-current", "date")
    expect(first).toHaveAttribute("aria-pressed", "false")
    expect(screen.getByRole("button", { name: "1月2日、記事0件" })).toBeDisabled()
    expect(screen.getByRole("button", { name: "1月31日、記事0件" })).toBeInTheDocument()
    expect(screen.queryByRole("heading", { name: "1月1日" })).not.toBeInTheDocument()
    fireEvent.click(first)
    expect(first).toHaveAttribute("aria-pressed", "true")
    expect(screen.getByRole("heading", { name: "1月1日" })).toBeInTheDocument()
    expect(screen.getByText("articles:2")).toBeInTheDocument()
    fireEvent.click(screen.getByRole("button", { name: "翌月" }))
    expect(screen.queryByRole("heading", { name: "1月1日" })).not.toBeInTheDocument()
    expect(screen.queryByRole("button", { name: "2月30日、記事0件" })).not.toBeInTheDocument()
    fireEvent.click(screen.getByRole("button", { name: "2月29日、記事1件" }))
    expect(screen.getByRole("heading", { name: "2月29日" })).toBeInTheDocument()
    expect(requestJson).toHaveBeenCalledTimes(1)
    expect(screen.getByRole("heading", { name: "2月29日" })).toBeInTheDocument()
    fireEvent.mouseDown(screen.getByRole("combobox", { name: "月" }))
    fireEvent.click(screen.getByRole("option", { name: "12月", exact: true }))
    expect(screen.queryByRole("heading", { name: "2月29日" })).not.toBeInTheDocument()
    fireEvent.click(screen.getByRole("button", { name: "翌月" }))
    expect(screen.getByRole("button", { name: "1月1日、記事2件" })).toBeInTheDocument()
    fireEvent.click(screen.getByRole("button", { name: "前月" }))
    expect(screen.getByRole("button", { name: "12月31日、記事0件" })).toBeInTheDocument()
    vi.useRealTimers()
  })

  it("こよみの取得失敗から再試行し、空の一覧を表示する", async () => {
    let rejectInitialRequest
    let resolveRetryRequest
    requestJson
      .mockReturnValueOnce(
        new Promise((_, reject) => {
          rejectInitialRequest = reject
        }),
      )
      .mockReturnValueOnce(
        new Promise((resolve) => {
          resolveRetryRequest = resolve
        }),
      )
    render(<Home articles={[]} />)
    openCalendar()
    await act(async () => {
      rejectInitialRequest(new Error("failed"))
    })
    expect(requestJson).toHaveBeenCalledTimes(1)
    fireEvent.click(screen.getByRole("button", { name: "再試行" }))
    expect(requestJson).toHaveBeenCalledTimes(2)
    await act(async () => {
      resolveRetryRequest({ groups: [] })
    })
    expect(await screen.findByText("記事がありません。")).toBeInTheDocument()
    expect(requestJson).toHaveBeenCalledTimes(2)
  })

  it("ホームの4タブを順に表示し、新着から記事一覧へ誘導する", async () => {
    render(
      <Home articles={[{ id: "latest", title: "最近の記事" }]} calendarArticle={{ id: "old", title: "去年の記事" }} />,
    )
    expect(screen.getAllByRole("tab").map((tab) => tab.textContent)).toEqual(["新着", "よりぬき", "書き出し", "こよみ"])
    expect(screen.getByRole("tab", { name: "新着" })).toHaveAttribute("aria-selected", "true")
    expect(screen.getByRole("link", { name: "最近の記事" })).toHaveAttribute("href", "/articles/latest")
    expect(screen.getByRole("link", { name: "すべての記事を見る" })).toHaveAttribute("href", "/articles")
    expect(requestJson).not.toHaveBeenCalled()
    requestJson.mockResolvedValueOnce({
      theme: "思い込み",
      introduction: "紹介文",
      articles: [{ id: "chosen", title: "よりぬき記事" }],
    })
    fireEvent.click(screen.getByRole("tab", { name: "よりぬき" }))
    expect(await screen.findByRole("heading", { level: 2, name: "思い込み" })).toBeInTheDocument()
    expect(screen.getByRole("link", { name: "よりぬき記事" })).toHaveAttribute("href", "/articles/chosen")
    openCalendar()
    expect(screen.getByRole("link", { name: "去年の記事" })).toHaveAttribute("href", "/articles/old")
    await waitFor(() =>
      expect(requestJson.mock.calls.map(([url]) => url)).toEqual([
        "/api/app/editorial_articles",
        "/api/app/calendar_articles",
      ]),
    )
  })

  it.each([
    [{}],
    [null],
    [{ monthDay: 12, articles: [] }],
    [{ monthDay: "1/01", articles: [] }],
    [{ monthDay: "01/01", articles: null }],
  ])("不正なこよみグループを保存せず再試行できる: %j", async (...groups) => {
    requestJson.mockResolvedValueOnce({ groups }).mockResolvedValueOnce({ groups: [] })
    render(<Home articles={[]} />)
    openCalendar()
    expect(await screen.findByText("記事を読み込めませんでした。")).toBeInTheDocument()
    expect(rememberedStates.has("home-calendar")).toBe(false)
    fireEvent.click(screen.getByRole("button", { name: "再試行" }))
    expect(await screen.findByText("記事がありません。")).toBeInTheDocument()
  })

  it.each([null, {}, { groups: null }, { groups: {} }])(
    "不正なこよみ応答を保存せず同じURLから再試行する: %j",
    async (payload) => {
      requestJson.mockResolvedValueOnce(payload).mockResolvedValueOnce({ groups: [] })
      render(<Home articles={[]} />)
      openCalendar()
      expect(await screen.findByText("記事を読み込めませんでした。")).toBeInTheDocument()
      expect(rememberedStates.has("home-calendar")).toBe(false)
      fireEvent.click(screen.getByRole("button", { name: "再試行" }))
      expect(await screen.findByText("記事がありません。")).toBeInTheDocument()
      expect(requestJson.mock.calls.map(([url]) => url)).toEqual([
        "/api/app/calendar_articles",
        "/api/app/calendar_articles",
      ])
    },
  )

  it("ホームを離れた取得を中断し、遅い旧応答で再訪後のこよみを上書きしない", async () => {
    const { router } = await import("@inertiajs/react")
    const response = { groups: [{ monthDay: "01/01", articles: [] }] }
    const oldRequest = Promise.withResolvers()
    const currentRequest = Promise.withResolvers()
    requestJson.mockReturnValueOnce(oldRequest.promise).mockReturnValueOnce(currentRequest.promise)
    const firstVisit = render(<Home articles={[]} />)
    openCalendar()
    const oldSignal = requestJson.mock.calls[0][1].signal
    firstVisit.unmount()
    expect(oldSignal.aborted).toBe(true)
    expect(rememberedStates.has("home-calendar")).toBe(false)
    const secondVisit = render(<Home articles={[]} />)
    openCalendar()
    expect(requestJson.mock.calls.map(([url]) => url)).toEqual([
      "/api/app/calendar_articles",
      "/api/app/calendar_articles",
    ])
    expect(requestJson.mock.calls[1][1].signal.aborted).toBe(false)
    window.history.replaceState({ page: { rememberedState: { other: "preserved" } } }, "")
    try {
      await act(async () => currentRequest.resolve(response))
      expect(screen.getByRole("button", { name: "前月" })).toBeInTheDocument()
      const currentHistory = structuredClone(window.history.state)
      expect(currentHistory.page.rememberedState).toMatchObject({
        other: "preserved",
        "home-calendar": response.groups,
      })
      router.remember.mockClear()

      // Abortを無視して完了する通信でも、古い結果を履歴に書き込ませない。
      await act(async () => oldRequest.resolve({ groups: [] }))
      expect(screen.getByRole("button", { name: "前月" })).toBeInTheDocument()
      expect(rememberedStates.get("home-calendar")).toEqual(response.groups)
      expect(window.history.state).toEqual(currentHistory)
      expect(router.remember).not.toHaveBeenCalled()
      secondVisit.unmount()
      render(<Home articles={[]} />)
      openCalendar()
      expect(screen.getByRole("button", { name: "前月" })).toBeInTheDocument()
      expect(requestJson).toHaveBeenCalledTimes(2)
    } finally {
      window.history.replaceState(null, "")
    }
  })

  it("取得済みの空配列を復元し、未取得として再リクエストしない", () => {
    rememberedStates.set("home-calendar", [])
    render(<Home articles={[]} />)
    openCalendar()
    expect(screen.getByText("記事がありません。")).toBeInTheDocument()
    expect(screen.queryByText("記事を読み込んでいます…")).not.toBeInTheDocument()
    expect(requestJson).not.toHaveBeenCalled()
  })
})

describe("Home beginnings", () => {
  it("書き出しを開いたときだけ全期間を取得し、フィードのページと独立して保持する", async () => {
    const all = Array.from({ length: 120 }, (_, index) => ({ id: `article-${index}`, content: "本文。" }))
    requestJson.mockResolvedValue({ articles: all })
    render(<Home articles={[all[0]]} />)
    expect(requestJson).not.toHaveBeenCalled()
    fireEvent.click(screen.getByRole("tab", { name: "書き出し" }))
    expect(screen.queryByTestId("sentence-feed")).not.toBeInTheDocument()
    expect(await screen.findByTestId("sentence-feed")).toHaveTextContent("articles:120")
    expect(screen.getByTestId("sentence-feed")).toHaveAttribute("data-has-more", "false")
    expect(screen.queryByRole("button", { name: "さらに読み込む" })).not.toBeInTheDocument()
    expect(requestJson.mock.calls[0][0]).toBe("/api/app/sentence_articles")
    fireEvent.click(screen.getByRole("tab", { name: "新着" }))
    expect(screen.getByTestId("articles-list")).toHaveTextContent("articles:1")
    fireEvent.click(screen.getByRole("tab", { name: "書き出し" }))
    expect(screen.getByTestId("sentence-feed")).toHaveTextContent("articles:120")
    expect(requestJson).toHaveBeenCalledOnce()
  })

  it("書き出しの取得失敗時は最近の記事を表示せず再試行できる", async () => {
    requestJson.mockRejectedValueOnce(new Error("unavailable")).mockResolvedValueOnce({ articles: [] })
    render(<Home articles={[{ id: "recent" }]} />)
    fireEvent.click(screen.getByRole("tab", { name: "書き出し" }))
    fireEvent.click(await screen.findByRole("button", { name: "再試行" }))
    expect(await screen.findByTestId("sentence-feed")).toHaveTextContent("articles:0")
  })

  it("書き出しを閉じた取得を中断し、遅い旧応答で開き直した結果を上書きしない", async () => {
    const { router } = await import("@inertiajs/react")
    const response = { articles: [{ id: "current", content: "現在の記事。" }] }
    const oldRequest = Promise.withResolvers()
    const currentRequest = Promise.withResolvers()
    requestJson.mockReturnValueOnce(oldRequest.promise).mockReturnValueOnce(currentRequest.promise)
    const page = render(<Home articles={[]} />)
    fireEvent.click(screen.getByRole("tab", { name: "書き出し" }))
    const oldSignal = requestJson.mock.calls[0][1].signal
    fireEvent.click(screen.getByRole("tab", { name: "新着" }))
    expect(oldSignal.aborted).toBe(true)
    expect(rememberedStates.has("home-sentence-articles")).toBe(false)
    fireEvent.click(screen.getByRole("tab", { name: "書き出し" }))
    expect(requestJson.mock.calls.map(([url]) => url)).toEqual([
      "/api/app/sentence_articles",
      "/api/app/sentence_articles",
    ])
    expect(requestJson.mock.calls[1][1].signal.aborted).toBe(false)
    window.history.replaceState({ page: { rememberedState: { other: "preserved" } } }, "")
    try {
      await act(async () => currentRequest.resolve(response))
      expect(screen.getByText("articles:1")).toBeInTheDocument()
      const currentHistory = structuredClone(window.history.state)
      expect(currentHistory.page.rememberedState).toMatchObject({
        other: "preserved",
        "home-sentence-articles": response.articles,
      })
      router.remember.mockClear()

      // Abortを無視して完了する通信でも、古い結果を履歴に書き込ませない。
      await act(async () => oldRequest.resolve({ articles: [] }))
      expect(screen.getByText("articles:1")).toBeInTheDocument()
      expect(rememberedStates.get("home-sentence-articles")).toEqual(response.articles)
      expect(window.history.state).toEqual(currentHistory)
      expect(router.remember).not.toHaveBeenCalled()
      page.unmount()
      render(<Home articles={[]} />)
      expect(screen.getByText("articles:1")).toBeInTheDocument()
      expect(requestJson).toHaveBeenCalledTimes(2)
    } finally {
      window.history.replaceState(null, "")
    }
  })

  it("取得済みの空配列を復元し、未取得として再リクエストしない", () => {
    rememberedStates.set("home-sentence-articles", [])
    render(<Home articles={[]} />)
    fireEvent.click(screen.getByRole("tab", { name: "書き出し" }))
    expect(screen.getByText("articles:0")).toBeInTheDocument()
    expect(screen.queryByText("記事を読み込んでいます…")).not.toBeInTheDocument()
    expect(requestJson).not.toHaveBeenCalled()
  })

  it.each([
    {},
    { articles: null },
    { articles: {} },
    { articles: [null] },
    { articles: [{ id: 1, content: "本文" }] },
    { articles: [{ id: "one", content: null }] },
  ])("不正な書き出し応答を履歴に保存せず、同じURLから再試行する: %j", async (payload) => {
    requestJson.mockResolvedValueOnce(payload).mockResolvedValueOnce({ articles: [] })
    render(<Home articles={[{ id: "recent" }]} />)
    fireEvent.click(screen.getByRole("tab", { name: "書き出し" }))
    expect(await screen.findByText("記事を読み込めませんでした。")).toBeInTheDocument()
    expect(screen.queryByTestId("sentence-feed")).not.toBeInTheDocument()
    expect(rememberedStates.has("home-sentence-articles")).toBe(false)
    fireEvent.click(screen.getByRole("button", { name: "再試行" }))
    expect(await screen.findByTestId("sentence-feed")).toHaveTextContent("articles:0")
    expect(requestJson.mock.calls.map(([url]) => url)).toEqual([
      "/api/app/sentence_articles",
      "/api/app/sentence_articles",
    ])
    expect(rememberedStates.get("home-sentence-articles")).toEqual([])
  })
})
