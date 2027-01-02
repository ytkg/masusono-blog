import { rememberedStates } from "../test/articlePageMocks"
import { act, fireEvent, render, screen, within } from "@testing-library/react"
import { beforeEach, describe, expect, it, vi } from "vitest"
import Home from "./home"
import { requestJson } from "@/shared/lib/fetchJson"

vi.mock("../features/blog/SentenceFeed", () => ({
  default: ({ articles, hasMore }) => (
    <div data-testid="sentence-feed" data-has-more={String(hasMore)}>
      articles:{articles.length}
    </div>
  ),
}))

vi.mock("@/shared/lib/userId", () => ({
  ensureUserIdCookie: vi.fn(),
}))

const calendarEndpoint = "/api/app/calendar_articles"
const sentenceEndpoint = "/api/app/sentence_articles"
const defaultResponse = {
  [calendarEndpoint]: { groups: [] },
  [sentenceEndpoint]: { articles: [] },
}

function mockEndpoint(endpoint) {
  const request = vi.fn().mockResolvedValue(defaultResponse[endpoint])
  requestJson.mockImplementation((url, options) =>
    url === endpoint ? request(options) : Promise.resolve(defaultResponse[url]),
  )
  return request
}

beforeEach(() => {
  requestJson.mockImplementation((url) => Promise.resolve(defaultResponse[url]))
})

it("ホームに4つのセクションを順に表示し、新着から記事一覧へ誘導する", async () => {
  const { ensureUserIdCookie } = await import("@/shared/lib/userId")
  render(
    <Home
      articles={[{ id: "article-1", title: "記事1" }]}
      editorial={{ theme: "思い込み", introduction: "紹介", articles: [{ id: "pick-1" }] }}
    />,
  )

  expect(ensureUserIdCookie).toHaveBeenCalledTimes(1)
  expect(screen.queryByRole("tablist")).not.toBeInTheDocument()
  const sections = ["よりぬき", "新着", "こよみ", "書き出し"]
  expect(screen.getAllByRole("region")).toEqual(sections.map((name) => screen.getByRole("region", { name })))
  expect(screen.getByRole("heading", { name: "思い込み" })).toBeInTheDocument()
  const latest = within(screen.getByRole("region", { name: "新着" }))
  expect(latest.getByTestId("articles-list")).toHaveTextContent("articles:1")
  expect(latest.getByRole("link", { name: "すべての記事を見る" })).toHaveAttribute("href", "/articles")
  expect(await screen.findByTestId("sentence-feed")).toBeInTheDocument()
  expect(requestJson.mock.calls.map(([url]) => url)).toEqual([calendarEndpoint, sentenceEndpoint])
})

it("画面に近づいたセクションだけ取得し、繰り返し検知しても再取得しない", async () => {
  const observers = new Map()
  vi.stubGlobal(
    "IntersectionObserver",
    class {
      constructor(callback) {
        this.callback = callback
      }
      observe(element) {
        observers.set(element.closest("section").getAttribute("aria-labelledby"), this.callback)
      }
      disconnect() {}
    },
  )
  render(<Home />)
  expect(requestJson).not.toHaveBeenCalled()

  await act(async () => {
    observers.get("home-calendar")([{ isIntersecting: false }])
    observers.get("home-beginnings")([{ isIntersecting: false }])
  })
  expect(requestJson).not.toHaveBeenCalled()

  await act(async () => {
    observers.get("home-calendar")([{ isIntersecting: true }])
    observers.get("home-calendar")([{ isIntersecting: true }])
  })
  expect(requestJson.mock.calls.map(([url]) => url)).toEqual([calendarEndpoint])
  expect(screen.queryByTestId("sentence-feed")).not.toBeInTheDocument()

  await act(async () => observers.get("home-beginnings")([{ isIntersecting: true }]))
  expect(requestJson.mock.calls.map(([url]) => url)).toEqual([calendarEndpoint, sentenceEndpoint])
  expect(await screen.findByTestId("sentence-feed")).toBeInTheDocument()
})

describe("Home sentence feed", () => {
  it("書き出しの候補を新着とは別に取得する", async () => {
    const all = Array.from({ length: 120 }, (_, index) => ({ id: `article-${index}`, content: "本文。" }))
    const request = mockEndpoint(sentenceEndpoint).mockResolvedValue({ articles: all })
    render(<Home articles={[all[0]]} />)

    expect(await screen.findByTestId("sentence-feed")).toHaveTextContent("articles:120")
    expect(screen.getByTestId("sentence-feed")).toHaveAttribute("data-has-more", "false")
    expect(within(screen.getByRole("region", { name: "新着" })).getByTestId("articles-list")).toHaveTextContent(
      "articles:1",
    )
    expect(request).toHaveBeenCalledOnce()
  })

  it("書き出しの取得失敗時は最近の記事を表示せず再試行できる", async () => {
    mockEndpoint(sentenceEndpoint)
      .mockRejectedValueOnce(new Error("unavailable"))
      .mockResolvedValueOnce({ articles: [] })
    render(<Home articles={[{ id: "recent" }]} />)
    fireEvent.click(await screen.findByRole("button", { name: "再試行" }))
    expect(await screen.findByTestId("sentence-feed")).toHaveTextContent("articles:0")
  })

  it.each([
    {},
    { articles: null },
    { articles: {} },
    { articles: [null] },
    { articles: [{ id: 1, content: "本文" }] },
    { articles: [{ id: "one", content: null }] },
  ])("不正な書き出し応答を履歴に保存せず、同じURLから再試行する: %j", async (payload) => {
    const request = mockEndpoint(sentenceEndpoint)
      .mockResolvedValueOnce(payload)
      .mockResolvedValueOnce({ articles: [] })
    render(<Home articles={[{ id: "recent" }]} />)
    expect(await screen.findByText("記事を読み込めませんでした。")).toBeInTheDocument()
    expect(screen.queryByTestId("sentence-feed")).not.toBeInTheDocument()
    expect(rememberedStates.has("home-sentence-articles")).toBe(false)
    fireEvent.click(screen.getByRole("button", { name: "再試行" }))
    expect(await screen.findByTestId("sentence-feed")).toHaveTextContent("articles:0")
    expect(request).toHaveBeenCalledTimes(2)
    expect(rememberedStates.get("home-sentence-articles")).toEqual([])
  })
})

describe("Home calendar", () => {
  it("今月を未選択で表示し、日付選択・月変更ができる", async () => {
    vi.setSystemTime(new Date("2026-01-01T00:00:00+09:00"))
    mockEndpoint(calendarEndpoint).mockResolvedValue({
      groups: [
        { monthDay: "01/01", articles: [{ id: "new" }, { id: "old" }] },
        { monthDay: "02/29", articles: [{ id: "leap" }] },
      ],
    })
    render(<Home articles={[]} />)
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
    const request = mockEndpoint(calendarEndpoint)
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
    await act(async () => {
      rejectInitialRequest(new Error("failed"))
    })
    fireEvent.click(screen.getByRole("button", { name: "再試行" }))
    expect(request).toHaveBeenCalledTimes(2)
    await act(async () => {
      resolveRetryRequest({ groups: [] })
    })
    expect(await screen.findByText("記事がありません。")).toBeInTheDocument()
    expect(request).toHaveBeenCalledTimes(2)
  })

  it.each([
    [{}],
    [null],
    [{ monthDay: 12, articles: [] }],
    [{ monthDay: "1/01", articles: [] }],
    [{ monthDay: "01/01", articles: null }],
  ])("不正なこよみグループを保存せず再試行できる: %j", async (...groups) => {
    mockEndpoint(calendarEndpoint).mockResolvedValueOnce({ groups }).mockResolvedValueOnce({ groups: [] })
    render(<Home articles={[]} />)
    expect(await screen.findByText("記事を読み込めませんでした。")).toBeInTheDocument()
    expect(rememberedStates.has("home-calendar")).toBe(false)
    fireEvent.click(screen.getByRole("button", { name: "再試行" }))
    expect(await screen.findByText("記事がありません。")).toBeInTheDocument()
  })

  it.each([null, {}, { groups: null }, { groups: {} }])(
    "不正なこよみ応答を保存せず同じURLから再試行する: %j",
    async (payload) => {
      const request = mockEndpoint(calendarEndpoint)
        .mockResolvedValueOnce(payload)
        .mockResolvedValueOnce({ groups: [] })
      render(<Home articles={[]} />)
      expect(await screen.findByText("記事を読み込めませんでした。")).toBeInTheDocument()
      expect(rememberedStates.has("home-calendar")).toBe(false)
      fireEvent.click(screen.getByRole("button", { name: "再試行" }))
      expect(await screen.findByText("記事がありません。")).toBeInTheDocument()
      expect(request).toHaveBeenCalledTimes(2)
    },
  )
})

describe("Home feed history", () => {
  describe.each([
    {
      section: "こよみ",
      key: "home-calendar",
      field: "groups",
      endpoint: "/api/app/calendar_articles",
      collection: [{ monthDay: "01/01", articles: [] }],
      loadedText: "前月",
    },
    {
      section: "書き出し",
      key: "home-sentence-articles",
      field: "articles",
      endpoint: "/api/app/sentence_articles",
      collection: [{ id: "current", content: "現在の記事。" }],
      loadedText: "articles:1",
    },
  ])("$section の取得と履歴", ({ section, key, field, endpoint, collection, loadedText }) => {
    it("離脱した取得を中断し、再取得後の画面・履歴を遅い旧応答で上書きしない", async () => {
      const { router } = await import("@inertiajs/react")
      const sectionView = () => within(screen.getByRole("region", { name: section }))
      const loaded = () =>
        section === "こよみ"
          ? sectionView().getByRole("button", { name: loadedText })
          : sectionView().getByText(loadedText)
      const oldRequest = Promise.withResolvers()
      const currentRequest = Promise.withResolvers()
      const request = mockEndpoint(endpoint)
        .mockReturnValueOnce(oldRequest.promise)
        .mockReturnValueOnce(currentRequest.promise)
      const home = render(<Home articles={[]} />)
      const oldSignal = request.mock.calls[0][0].signal
      home.unmount()
      expect(oldSignal.aborted).toBe(true)
      expect(rememberedStates.has(key)).toBe(false)
      const revisit = render(<Home articles={[]} />)
      expect(request).toHaveBeenCalledTimes(2)
      expect(request.mock.calls[1][0].signal.aborted).toBe(false)
      window.history.replaceState({ page: { rememberedState: { other: "preserved" } } }, "")
      try {
        await act(async () => currentRequest.resolve({ [field]: collection }))
        expect(loaded()).toBeInTheDocument()
        const currentHistory = structuredClone(window.history.state)
        expect(currentHistory.page.rememberedState).toMatchObject({ other: "preserved", [key]: collection })
        router.remember.mockClear()

        // Abortを無視して完了する通信でも、古い結果を履歴に書き込ませない。
        await act(async () => oldRequest.resolve({ [field]: [] }))
        expect(loaded()).toBeInTheDocument()
        expect(rememberedStates.get(key)).toEqual(collection)
        expect(window.history.state).toEqual(currentHistory)
        expect(router.remember).not.toHaveBeenCalled()
        revisit.unmount()
        render(<Home articles={[]} />)
        expect(loaded()).toBeInTheDocument()
        expect(request).toHaveBeenCalledTimes(2)
      } finally {
        window.history.replaceState(null, "")
      }
    })

    it("取得済みの空配列を復元し、未取得として再リクエストしない", async () => {
      rememberedStates.set(key, [])
      render(<Home articles={[]} />)
      await act(async () => {})
      const feed = within(screen.getByRole("region", { name: section }))
      expect(feed.getByText(section === "こよみ" ? "記事がありません。" : "articles:0")).toBeInTheDocument()
      expect(screen.queryByText("記事を読み込んでいます…")).not.toBeInTheDocument()
      expect(requestJson.mock.calls.map(([url]) => url)).not.toContain(endpoint)
    })
  })
})
