import { expect, test } from "@playwright/test"
import { mockExternalAssets, waitForClientReady } from "./helpers"

// Service Worker fetches bypass page.route and would defeat the delayed layout checks.
test.use({ serviceWorkers: "block" })

async function newStaticPage(context) {
  const page = await context.newPage()
  await mockExternalAssets(page)
  return page
}

const pages = [
  ["/articles/visual-article-1", "駅を出て、いつもと違う道を歩きました。"],
  ["/articles/visual-article-2", "久しぶりに友人と集まりました。"],
]

for (const [path, text] of pages) {
  test(`SSR初回HTML: ${path}`, async ({ browser, baseURL }) => {
    const context = await browser.newContext({ javaScriptEnabled: false, baseURL })
    try {
      const page = await newStaticPage(context)
      const response = await page.goto(path)
      expect(response.status()).toBe(200)
      await expect(page.locator("#app[data-server-rendered]")).toBeVisible()
      await expect(page.locator("main")).toContainText(text)
      await expect(page.locator("head title")).toHaveCount(1)
      await expect(page.locator('meta[name="description"]')).toHaveCount(1)
      await expect(page.locator('link[rel="canonical"]')).toHaveAttribute("href", `https://masusono.com${path}`)
      await expect(page.locator("main a[href]").first()).toBeVisible()
      const imageUrl = await page.locator('meta[property="og:image"]').getAttribute("content")
      expect(imageUrl).toMatch(/^https:\/\/masusono.com\/articles\/[^/]+\/ogp\/[a-f0-9]{24}\.png$/)
      expect(imageUrl.startsWith(`https://masusono.com${path}/ogp/`)).toBe(true)
      await expect(page.locator('meta[name="twitter:image"]')).toHaveAttribute("content", imageUrl)
      await expect(page.locator('meta[name="twitter:card"]')).toHaveAttribute("content", "summary_large_image")
      const image = await context.request.get(new URL(imageUrl).pathname)
      expect(image.status()).toBe(200)
      expect(image.headers()["content-type"]).toMatch(/^image\/png/)
      const bytes = await image.body()
      expect([bytes.readUInt32BE(16), bytes.readUInt32BE(20)]).toEqual([1200, 630])
    } finally {
      await context.close()
    }
  })
}

test("トップページの初回HTMLに説明文と記事一覧を含める", async ({ browser, baseURL }) => {
  const context = await browser.newContext({ javaScriptEnabled: false, baseURL })
  try {
    const page = await newStaticPage(context)
    const response = await page.goto("/")
    expect(response.status()).toBe(200)
    await expect(page.locator("#app[data-server-rendered]")).toBeVisible()
    await expect(page.locator("head title")).toHaveCount(1)
    await expect(page.locator('meta[name="description"]')).toHaveCount(1)
    await expect(page.locator('meta[name="description"]')).toHaveAttribute(
      "content",
      "増田とその仲間たちが、日々の出来事や思ったことを気ままに綴る「増田とその他！」。日常のブログから、気軽に遊べるミニゲームまで。",
    )
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute("href", "https://masusono.com/")
    await expect(page.locator("#home > section > div > :is(h1, h2)")).toHaveText(["よりぬき", "新着", "こよみ", "書き出し"])
    const picks = page.getByRole("region", { name: "よりぬき" })
    await expect(picks.getByRole("heading", { name: "思い込み" })).toBeVisible()
    await expect(picks.getByText(/^大人になったらできるはずだったこと。/)).toBeVisible()
    await expect(picks.getByRole("link", { name: "思ってたんと違う。" })).toHaveAttribute("href", "/articles/1us1swtyc")
    await expect(page.getByRole("link", { name: "週末の散歩で見つけたもの", exact: true })).toBeVisible()
    await expect(page.locator("main")).toContainText("駅を出て、いつもと違う道を歩きました。")

    const indexResponse = await page.goto("/articles")
    expect(indexResponse.status()).toBe(200)
    await expect(page.locator("#app[data-server-rendered]")).toBeVisible()
    await expect(page).toHaveTitle("記事 | 増田とその他！")
    await expect(page.getByRole("heading", { name: "記事", exact: true, level: 1 })).toBeVisible()
    await expect(page.getByRole("link", { name: "週末の散歩で見つけたもの", exact: true })).toBeVisible()
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute("href", "https://masusono.com/articles")
  } finally {
    await context.close()
  }
})

test("未定義のURLでも初回HTMLで404ページを表示する", async ({ browser, baseURL }) => {
  const context = await browser.newContext({ javaScriptEnabled: false, baseURL })
  try {
    const page = await newStaticPage(context)
    const response = await page.goto("/blog/retired-article")
    expect(response.status()).toBe(404)
    await expect(page.locator("#app[data-server-rendered]")).toBeVisible()
    await expect(page.getByRole("heading", { name: "ページが見つかりません" })).toBeVisible()
    await expect(page.getByRole("link", { name: "ホームに戻る" })).toHaveAttribute("href", "/")
  } finally {
    await context.close()
  }
})

for (const path of ["/authors", "/authors/visual-author-1"]) {
  test(`著者ページの初回HTML: ${path}`, async ({ browser, baseURL }) => {
    const context = await browser.newContext({ javaScriptEnabled: false, baseURL })
    try {
      const page = await newStaticPage(context)
      const response = await page.goto(path)
      expect(response.status()).toBe(200)
      await expect(page.locator("#app[data-server-rendered]")).toBeVisible()
      await expect(page.locator('link[rel="canonical"]')).toHaveAttribute("href", `https://masusono.com${path}`)
      if (path !== "/authors") {
        const data = JSON.parse(await page.locator('script[type="application/ld+json"]').textContent())
        expect(data["@type"]).toBe("ProfilePage")
        expect(data.mainEntity.url).toBe(`https://masusono.com${path}`)
      }
    } finally {
      await context.close()
    }
  })
}

for (const path of ["/about"]) {
  test(`SSR対象外の初回HTML: ${path}`, async ({ browser, baseURL }) => {
    const context = await browser.newContext({ javaScriptEnabled: false, baseURL })
    try {
      const page = await newStaticPage(context)
      const response = await page.goto(path)
      expect(response.status()).toBe(200)
      await expect(page.locator("#app")).toBeAttached()
      await expect(page.locator("#app[data-server-rendered]")).toHaveCount(0)
      await expect(page.locator('script[data-page="app"]')).toHaveCount(1)
      await expect(page.locator("main")).toHaveCount(0)
    } finally {
      await context.close()
    }
  })
}

test("SSRのhydrationとInertia遷移後も操作できる", async ({ page }) => {
  await mockExternalAssets(page)
  const errors = []
  page.on("pageerror", (error) => errors.push(error.message))
  page.on("console", (message) => {
    if (message.type() === "error" && /hydration|hydrating|didn't match|Minified React error/i.test(message.text()))
      errors.push(message.text())
  })
  await page.goto("/")
  await waitForClientReady(page)
  await expect(page.locator("#app[data-server-rendered]")).toBeVisible()
  await expect(page.getByRole("heading", { name: "思い込み" })).toBeVisible()
  await page.getByRole("link", { name: "週末の散歩で見つけたもの", exact: true }).click()
  await expect(page).toHaveURL(/\/articles\/visual-article-1$/)
  await page.reload()
  await waitForClientReady(page)
  await expect(page.locator("#app[data-server-rendered]")).toBeVisible()
  await page.getByRole("button", { name: "記事メニューを開く" }).click()
  await expect(page.getByRole("menu")).toBeVisible()
  await page.keyboard.press("Escape")
  await page.getByRole("link", { name: "ホーム", exact: true }).click()
  await expect(page).toHaveURL(/\/$/)
  await page.getByRole("link", { name: "週末の散歩で見つけたもの", exact: true }).click()
  await expect(page).toHaveURL(/\/articles\/visual-article-1$/)
  await expect(page.locator("head title")).toHaveCount(1)
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute(
    "href",
    "https://masusono.com/articles/visual-article-1",
  )
  await expect(page.getByRole("heading", { name: "週末の散歩で見つけたもの" })).toBeVisible()
  expect(errors).toEqual([])
})

test("SSR stays unready until delayed layout JavaScript hydrates", async ({ page }) => {
  await mockExternalAssets(page)
  let release
  let layoutRequested = false
  const layoutReady = new Promise((resolve) => {
    release = resolve
  })
  await page.route("**/vite/assets/AppLayout-*.js", async (route) => {
    layoutRequested = true
    await layoutReady
    await route.continue()
  })
  try {
    await page.goto("/")
    await expect(page.locator("#app[data-server-rendered]")).toBeVisible()
    await expect.poll(() => layoutRequested).toBe(true)
    await expect(page.locator("#app")).not.toHaveAttribute("data-client-ready", "true")
    release()
    await waitForClientReady(page)
  } finally {
    release()
  }
})

test("native article links initialize history before returning home", async ({ page }) => {
  await mockExternalAssets(page)
  await page.goto("/articles/visual-article-2")
  await waitForClientReady(page)
  let release
  let layoutRequested = false
  const layoutReady = new Promise((resolve) => {
    release = resolve
  })
  await page.route("**/vite/assets/AppLayout-*.js", async (route) => {
    layoutRequested = true
    await layoutReady
    await route.continue()
  })
  try {
    await page.getByRole("region", { name: "日常の記事" }).getByRole("link").click()
    await expect(page).toHaveURL(/\/articles\/visual-article-1$/)
    await expect.poll(() => layoutRequested).toBe(true)
    await expect(page.locator("#app")).not.toHaveAttribute("data-client-ready", "true")
    expect(await page.evaluate(() => history.state?.page?.url)).toBeUndefined()
    release()
    await waitForClientReady(page)
    await expect.poll(() => page.evaluate(() => history.state?.page?.url)).toBe("/articles/visual-article-1")
    await page.getByRole("link", { name: "ホーム", exact: true }).click()
    await expect(page).toHaveURL(/\/$/)
    await expect(page.getByRole("heading", { name: "思い込み" })).toBeVisible()
    await expect(page.getByRole("combobox", { name: "月" })).toBeVisible()
    await expect(page.getByTestId("sentence-feed")).toBeVisible()
    await page.goBack()
    await expect(page).toHaveURL(/\/articles\/visual-article-1$/)
    await expect(page.getByRole("heading", { name: "週末の散歩で見つけたもの" })).toBeVisible()
  } finally {
    release()
  }
})
