import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

let analytics
let browser
const browserId = "11111111-1111-4111-8111-111111111111"
const events = () => browser.dataLayer?.map((args) => [...args]).filter(([command]) => command === "event") ?? []

beforeEach(async () => {
  vi.resetModules()
  document.cookie = `user_id=${browserId}; Path=/`
  vi.stubGlobal("fetch", vi.fn().mockResolvedValue({ ok: true, json: async () => ({ allowed: true }) }))
  browser = { location: new URL("https://masusono.com/articles/a?utm_source=sns&utm_medium=social") }
  vi.stubGlobal("window", browser)
  document.head.innerHTML = '<meta name="ga4-measurement-id" content="G-5930S30RWS">'
  analytics = await import("./analytics")
})
afterEach(async () => {
  document.cookie = "user_id=; Max-Age=0; Path=/"
  vi.unstubAllGlobals()
  document.head.innerHTML = ""
})

describe("analytics", () => {
  it("records initial display, navigation and back/forward with committed titles, without rerender duplicates", async () => {
    await analytics.trackPageView("A")
    await analytics.trackPageView("A")
    const first = browser.location.href
    browser.location = new URL("https://masusono.com/articles/b")
    await analytics.trackPageView("B")
    browser.location = new URL(first)
    await analytics.trackPageView("A")
    browser.location = new URL("https://masusono.com/articles/b")
    await analytics.trackPageView("B")
    expect(events().map(([, name, parameters]) => [name, parameters.page_title])).toEqual([
      ["page_view", "A"],
      ["page_view", "B"],
      ["page_view", "A"],
      ["page_view", "B"],
    ])
    expect(events()[0][2].page_location).toBe(first)
    expect(events()[1][2].page_referrer).toBe(first)
    expect(document.querySelectorAll('script[src*="googletagmanager"]')).toHaveLength(1)
    expect([...browser.dataLayer[1]]).toEqual([
      "config",
      "G-5930S30RWS",
      {
        client_id: browserId,
        send_page_view: false,
        allow_google_signals: false,
        allow_ad_personalization_signals: false,
      },
    ])
  })

  it.each([
    "http://localhost:3838/",
    "https://preview.run.app/",
    "https://masusono.com/others",
    "https://masusono.com/api/app/management/articles",
  ])("excludes %s", async (href) => {
    browser.location = new URL(href)
    await analytics.trackPageView("Excluded")
    await analytics.trackRelatedArticleClick("a", "b", 1)
    await analytics.trackYearAgoArticleClick("a", "b", 1)
    expect(events()).toEqual([])
    expect(document.querySelector("script")).toBeNull()
  })

  it.each(["", "invalid"])("does nothing with missing or invalid ID: %s", async (id) => {
    document.querySelector("meta").content = id
    await expect(analytics.trackPageView("A")).resolves.toBeUndefined()
    expect(events()).toEqual([])
  })

  it("records related link source, target and one-based position", async () => {
    await analytics.trackRelatedArticleClick("a", "b", 2)
    expect(events()).toEqual([
      [
        "event",
        "related_article_click",
        {
          source_article_id: "a",
          target_article_id: "b",
          link_position: 2,
          transport_type: "beacon",
          send_to: "G-5930S30RWS",
        },
      ],
    ])
  })

  it("records year ago clicks separately with source, target and position", async () => {
    await analytics.trackYearAgoArticleClick("a", "b", 4)
    expect(events()).toEqual([
      [
        "event",
        "year_ago_article_click",
        {
          source_article_id: "a",
          target_article_id: "b",
          link_position: 4,
          transport_type: "beacon",
          send_to: "G-5930S30RWS",
        },
      ],
    ])
  })

  it("does not record fragment-only changes", async () => {
    await analytics.trackPageView("A")
    browser.location.hash = "section"
    await analytics.trackPageView("A")
    expect(events()).toHaveLength(1)
  })
  it("checks exclusion before initializing and blocks both click events", async () => {
    fetch.mockResolvedValue({ ok: true, json: async () => ({ allowed: false }) })
    await analytics.trackPageView("Owner")
    await analytics.trackRelatedArticleClick("a", "b", 1)
    await analytics.trackYearAgoArticleClick("a", "b", 1)
    expect(browser.gtag).toBeUndefined()
    expect(document.querySelector("script")).toBeNull()
    expect(browser["ga-disable-G-5930S30RWS"]).toBe(true)
  })

  it("fails closed when the policy request fails without breaking browsing", async () => {
    fetch.mockRejectedValue(new Error("offline"))
    await expect(analytics.trackPageView("A")).resolves.toBeUndefined()
    expect(events()).toEqual([])
  })

  it("does not send an invalid identifier or call the profile API", async () => {
    document.cookie = "user_id=invalid; Path=/"
    await analytics.trackPageView("A")
    expect(fetch).not.toHaveBeenCalled()
    expect(events()).toEqual([])
  })

  it("disables engagement immediately on navigation and rechecks exclusion", async () => {
    const handlers = {}
    browser.addEventListener = vi.fn()
    analytics.installAnalyticsNavigation({
      on: (name, handler) => {
        handlers[name] = handler
      },
    })
    await analytics.trackPageView("A")
    fetch.mockResolvedValue({ ok: true, json: async () => ({ allowed: false }) })
    handlers.before({ detail: { visit: { url: "https://masusono.com/articles/b" } } })
    expect(browser["ga-disable-G-5930S30RWS"]).toBe(true)
    browser.location = new URL("https://masusono.com/articles/b")
    await analytics.trackPageView("B")
    expect(events()).toHaveLength(1)
  })

  it.each(["finish", "page_view"])("%s が先に完了しても、同じ実訪問で判定APIを再送しない", async (first) => {
    const handlers = {}
    browser.addEventListener = vi.fn()
    analytics.installAnalyticsNavigation({
      on: (name, handler) => {
        handlers[name] = handler
      },
    })
    await analytics.trackPageView("A")
    const visit = { id: 1, url: "https://masusono.com/articles/b" }
    const event = { detail: { visit } }
    handlers.before(event)
    browser.location = new URL(visit.url)
    if (first === "finish") {
      handlers.finish(event)
      // Wait for the decision to be applied before React commits the page view.
      await vi.waitFor(() => expect(browser["ga-disable-G-5930S30RWS"]).toBe(false))
      await analytics.trackPageView("B")
    } else {
      await analytics.trackPageView("B")
      handlers.finish(event)
    }
    expect(fetch).toHaveBeenCalledTimes(2)
    expect(events().map(([, , parameters]) => parameters.page_title)).toEqual(["A", "B"])

    // A new navigation, even to the same URL, must recheck exclusion.
    fetch.mockResolvedValue({ ok: true, json: async () => ({ allowed: false }) })
    const revisit = { detail: { visit: { ...visit, id: 2 } } }
    handlers.before(revisit)
    handlers.finish(revisit)
    expect(fetch).toHaveBeenCalledTimes(3)
    await analytics.trackRelatedArticleClick("b", "a", 1)
    expect(browser["ga-disable-G-5930S30RWS"]).toBe(true)
    expect(events()).toHaveLength(2)
  })

  it.each(["finish", "popstate"])("%s とページビューの判定通信が並行しても1件にまとめる", async (kind) => {
    const handlers = {}
    const listeners = {}
    browser.addEventListener = vi.fn((name, handler) => {
      listeners[name] = handler
    })
    analytics.installAnalyticsNavigation({
      on: (name, handler) => {
        handlers[name] = handler
      },
    })
    const visit = { id: 1, url: "https://masusono.com/articles/b" }
    const event = { detail: { visit } }
    let resolvePolicy
    fetch.mockReturnValueOnce(new Promise((resolve) => (resolvePolicy = resolve)))
    if (kind === "finish") handlers.before(event)
    browser.location = new URL(visit.url)
    if (kind === "finish") handlers.finish(event)
    else listeners.popstate()
    const tracking = analytics.trackPageView("B")
    expect(fetch).toHaveBeenCalledOnce()
    expect(browser["ga-disable-G-5930S30RWS"]).toBe(true)
    expect(events()).toEqual([])
    resolvePolicy({ ok: true, json: async () => ({ allowed: false }) })
    await tracking
    expect(events()).toEqual([])
    expect(document.querySelector("script")).toBeNull()
    expect(browser["ga-disable-G-5930S30RWS"]).toBe(true)
  })

  it.each([true, false])(
    "先読みだけの完了時（prefetch: %s）は判定せず、実際の訪問では判定する",
    async (prefetchFlag) => {
      const handlers = {}
      browser.addEventListener = vi.fn()
      analytics.installAnalyticsNavigation({
        on: (name, handler) => {
          handlers[name] = handler
        },
      })
      const url = "https://masusono.com/articles/b"
      const prefetch = { id: 1, url, prefetch: true, async: true, headers: { Purpose: "prefetch" } }
      await analytics.trackPageView("A")
      handlers.before({ detail: { visit: prefetch } })
      handlers.finish({ detail: { visit: { ...prefetch, prefetch: prefetchFlag } } })
      expect(fetch).toHaveBeenCalledOnce()
      expect(browser["ga-disable-G-5930S30RWS"]).toBe(false)
      const visit = { detail: { visit: { id: 2, url } } }
      handlers.before(visit)
      browser.location = new URL(url)
      await analytics.trackPageView("B")
      handlers.finish(visit)
      expect(fetch).toHaveBeenCalledTimes(2)
      expect(events().map(([, , parameters]) => parameters.page_title)).toEqual(["A", "B"])
    },
  )

  it("遷移完了後にCookieが変わった場合はページビュー前に再判定する", async () => {
    const handlers = {}
    browser.addEventListener = vi.fn()
    analytics.installAnalyticsNavigation({
      on: (name, handler) => {
        handlers[name] = handler
      },
    })
    const event = { detail: { visit: { id: 1, url: "https://masusono.com/articles/b" } } }
    handlers.before(event)
    browser.location = new URL(event.detail.visit.url)
    handlers.finish(event)
    await vi.waitFor(() => expect(browser["ga-disable-G-5930S30RWS"]).toBe(false))
    document.cookie = "user_id=22222222-2222-4222-8222-222222222222; Path=/"
    fetch.mockResolvedValue({ ok: true, json: async () => ({ allowed: false }) })
    await analytics.trackPageView("B")
    expect(fetch).toHaveBeenCalledTimes(2)
    expect(events()).toEqual([])
    expect(browser["ga-disable-G-5930S30RWS"]).toBe(true)
  })

  it.each([{ cancelled: true }, { interrupted: true }, { async: true }])(
    "独立した完了イベント %j では既存の判定を再利用しない",
    async (flags) => {
      const handlers = {}
      browser.addEventListener = vi.fn()
      analytics.installAnalyticsNavigation({
        on: (name, handler) => {
          handlers[name] = handler
        },
      })
      const visit = { id: 1, url: "https://masusono.com/articles/b" }
      handlers.before({ detail: { visit } })
      browser.location = new URL(visit.url)
      await analytics.trackPageView("B")
      fetch.mockResolvedValue({ ok: true, json: async () => ({ allowed: false }) })
      handlers.finish({ detail: { visit: { ...visit, ...flags } } })
      expect(fetch).toHaveBeenCalledTimes(2)
      expect(browser["ga-disable-G-5930S30RWS"]).toBe(true)
      await analytics.trackRelatedArticleClick("b", "a", 1)
      expect(events()).toHaveLength(1)
      expect(browser["ga-disable-G-5930S30RWS"]).toBe(true)
    },
  )

  it("同じ遷移中に新しいCookieの判定が始まると古い許可応答では再開しない", async () => {
    const handlers = {}
    browser.addEventListener = vi.fn()
    analytics.installAnalyticsNavigation({
      on: (name, handler) => {
        handlers[name] = handler
      },
    })
    const event = { detail: { visit: { id: 1, url: "https://masusono.com/articles/b" } } }
    let resolvePolicy
    fetch.mockReturnValueOnce(new Promise((resolve) => (resolvePolicy = resolve)))
    handlers.before(event)
    browser.location = new URL(event.detail.visit.url)
    handlers.finish(event)
    const oldTracking = analytics.trackRelatedArticleClick("b", "a", 1)
    document.cookie = "user_id=22222222-2222-4222-8222-222222222222; Path=/"
    fetch.mockResolvedValue({ ok: true, json: async () => ({ allowed: false }) })
    await analytics.trackPageView("B")
    resolvePolicy({ ok: true, json: async () => ({ allowed: true }) })
    await oldTracking
    expect(fetch).toHaveBeenCalledTimes(2)
    expect(events()).toEqual([])
    expect(document.querySelector("script")).toBeNull()
    expect(browser["ga-disable-G-5930S30RWS"]).toBe(true)
  })

  it("deduplicates concurrent hydration calls", async () => {
    await Promise.all([analytics.trackPageView("A"), analytics.trackPageView("A")])
    expect(events()).toHaveLength(1)
  })
  it("keeps the UUID across navigation and uses a fresh UUID after Cookie deletion", async () => {
    await analytics.trackPageView("A")
    browser.location = new URL("https://masusono.com/articles/b")
    await analytics.trackPageView("B")
    expect(document.cookie).toContain(browserId)
    const freshId = "22222222-2222-4222-8222-222222222222"
    document.cookie = "user_id=; Max-Age=0; Path=/"
    vi.stubGlobal("crypto", { randomUUID: () => freshId })
    browser.location = new URL("https://masusono.com/articles/c")
    await analytics.trackPageView("C")
    const configs = browser.dataLayer.map((args) => [...args]).filter(([command]) => command === "config")
    expect(configs.map(([, , parameters]) => parameters.client_id)).toEqual([browserId, freshId])
    expect(fetch.mock.calls.every(([url]) => url === "/api/app/analytics.json")).toBe(true)
  })

  it("waits for the private policy before loading Google", async () => {
    let resolvePolicy
    fetch.mockReturnValue(
      new Promise((resolve) => {
        resolvePolicy = resolve
      }),
    )
    const tracking = analytics.trackPageView("A")
    expect(browser.gtag).toBeUndefined()
    expect(browser["ga-disable-G-5930S30RWS"]).toBe(true)
    resolvePolicy({ ok: true, json: async () => ({ allowed: false }) })
    await tracking
    expect(browser.gtag).toBeUndefined()
  })

  it("does not let an old policy response reenable engagement during navigation", async () => {
    let resolvePolicy
    fetch.mockReturnValue(
      new Promise((resolve) => {
        resolvePolicy = resolve
      }),
    )
    const handlers = {}
    browser.addEventListener = vi.fn()
    analytics.installAnalyticsNavigation({
      on: (name, handler) => {
        handlers[name] = handler
      },
    })
    const tracking = analytics.trackPageView("A")
    handlers.before({ detail: { visit: { url: "https://masusono.com/articles/b" } } })
    resolvePolicy({ ok: true, json: async () => ({ allowed: true }) })
    await tracking
    expect(browser["ga-disable-G-5930S30RWS"]).toBe(true)
    expect(events()).toEqual([])
  })
  it.each([{ prefetch: true }, { async: true }])("背景の遷移%jで現在ページの計測許可を失わない", async (background) => {
    const handlers = {}
    browser.addEventListener = vi.fn()
    analytics.installAnalyticsNavigation({
      on: (name, handler) => {
        handlers[name] = handler
      },
    })
    await analytics.trackPageView("A")
    handlers.before({ detail: { visit: { url: "/authors", ...background } } })
    await analytics.trackRelatedArticleClick("a", "b", 1)
    expect(browser["ga-disable-G-5930S30RWS"]).toBe(false)
    expect(fetch).toHaveBeenCalledOnce()
    expect(events().map(([, name]) => name)).toEqual(["page_view", "related_article_click"])
  })

  it.each(["finish", "popstate"])("%sで除外設定を再確認し、以後のクリックを送らない", async (name) => {
    const handlers = {}
    const listeners = {}
    browser.addEventListener = vi.fn((event, callback) => {
      listeners[event] = callback
    })
    analytics.installAnalyticsNavigation({
      on: (event, handler) => {
        handlers[event] = handler
      },
    })
    await analytics.trackPageView("A")
    fetch.mockResolvedValue({ ok: true, json: async () => ({ allowed: false }) })
    const previousCalls = fetch.mock.calls.length
    if (name === "finish") handlers.finish()
    else listeners.popstate()
    expect(browser["ga-disable-G-5930S30RWS"]).toBe(true)
    await analytics.trackRelatedArticleClick("a", "b", 1)
    expect(fetch.mock.calls.length).toBeGreaterThan(previousCalls)
    expect(events()).toHaveLength(1)
  })

  it("許可確認中にCookieが変わったら旧IDでGoogleを初期化しない", async () => {
    let resolvePolicy
    fetch.mockReturnValue(
      new Promise((resolve) => {
        resolvePolicy = resolve
      }),
    )
    const tracking = analytics.trackPageView("A")
    document.cookie = "user_id=22222222-2222-4222-8222-222222222222; Path=/"
    resolvePolicy({ ok: true, json: async () => ({ allowed: true }) })
    await tracking
    expect(events()).toEqual([])
    expect(document.querySelector("script")).toBeNull()
    expect(browser["ga-disable-G-5930S30RWS"]).toBe(true)
  })

  it("許可確認中に現在地が変わったら古いページ名を送信せず、最新ページを記録する", async () => {
    let resolvePolicy
    fetch.mockReturnValueOnce(
      new Promise((resolve) => {
        resolvePolicy = resolve
      }),
    )
    const tracking = analytics.trackPageView("Old title")
    browser.location = new URL("https://masusono.com/articles/b")
    resolvePolicy({ ok: true, json: async () => ({ allowed: true }) })
    await tracking
    expect(events()).toEqual([])
    await analytics.trackPageView("New title")
    expect(events()).toHaveLength(1)
    expect(events()[0][2]).toMatchObject({ page_title: "New title", page_location: browser.location.href })
  })

  it("許可確認の通信失敗後は同じURLを再試行でき、成功後は重複を送らない", async () => {
    fetch.mockRejectedValueOnce(new Error("offline"))
    await analytics.trackPageView("A")
    expect(events()).toEqual([])
    expect(document.querySelector("script")).toBeNull()
    await analytics.trackPageView("A")
    await analytics.trackPageView("A")
    expect(fetch).toHaveBeenCalledTimes(2)
    expect(events()).toHaveLength(1)
    expect(events()[0][2]).toMatchObject({ page_title: "A", page_location: browser.location.href })
  })
})
