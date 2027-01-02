import { expect, test } from "@playwright/test"
import { mockPageProps, openPage, scrollToHomeBeginnings } from "./helpers"

test.use({ serviceWorkers: "block" })

test("home fetches offscreen feeds only when the visitor scrolls near them", async ({ page, context }) => {
  await page.setViewportSize({ width: 390, height: 500 })
  const requests = { calendar: 0, sentence: 0 }
  await context.route("**/api/app/calendar_articles", (route) => {
    requests.calendar += 1
    return route.continue()
  })
  await context.route("**/api/app/sentence_articles", (route) => {
    requests.sentence += 1
    return route.continue()
  })
  await openPage(page, "/")
  await expect(page.getByRole("region", { name: "こよみ" })).not.toBeInViewport()
  await page.evaluate(() => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))))
  expect(requests).toEqual({ calendar: 0, sentence: 0 })

  await scrollToHomeBeginnings(page)
  await expect(page.getByTestId("sentence-feed")).toBeVisible()
  expect(requests).toEqual({ calendar: 1, sentence: 1 })
  await page.evaluate(() => window.scrollTo(0, 0))
  await scrollToHomeBeginnings(page)
  expect(requests).toEqual({ calendar: 1, sentence: 1 })
})

test("home beginnings waits for all periods and retries without displaying recent candidates", async ({
  page,
  context,
}) => {
  const articles = Array.from({ length: 120 }, (_, index) => ({
    id: `article-${index}`,
    content: `<p>記事${index}の書き出し。</p>`,
  }))
  await mockPageProps(page, "/", (props) => {
    props.articles = articles.slice(0, 10)
    props.pagination = { nextOffset: 10 }
  })
  let attempts = 0
  let shouldFail = true
  await context.route("**/api/app/sentence_articles", (route) => {
    attempts += 1
    return route.fulfill(shouldFail ? { status: 500, json: {} } : { json: { articles } })
  })
  await openPage(page, "/")
  await scrollToHomeBeginnings(page)
  const cards = page.locator(".sentence-card")
  await expect(page.getByText("記事を読み込めませんでした。")).toBeVisible()
  await expect(cards).toHaveCount(0)
  shouldFail = false
  await page.getByRole("region", { name: "書き出し" }).getByRole("button", { name: "再試行" }).click()
  await expect.poll(() => cards.count()).toBeGreaterThanOrEqual(80)
  const ids = await cards.evaluateAll((elements) =>
    elements.slice(0, 80).map((element) => element.getAttribute("href")),
  )
  expect(new Set(ids).size).toBe(80)
  expect(ids.some((id) => Number(id.split("-").at(-1)) >= 10)).toBe(true)
  const count = await cards.count()
  await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight))
  await expect.poll(() => cards.count()).toBeGreaterThan(count)
  expect(attempts).toBe(2)
})

test("home beginnings keeps cards separate when text grows and shrinks without resizing the viewport", async ({
  page,
  context,
}) => {
  const articles = Array.from({ length: 120 }, (_, index) => ({
    id: `font-${index}`,
    content: "<p>文字の大きさを変えても書き出しを読むことができます。</p>",
  }))
  await context.route("**/api/app/sentence_articles", (route) => route.fulfill({ json: { articles } }))
  await page.clock.install()
  await openPage(page, "/")
  await scrollToHomeBeginnings(page)
  const cards = page.locator(".sentence-card")
  await expect.poll(() => cards.count()).toBeGreaterThanOrEqual(80)
  // Finish the reveal-state timer so its one-time re-layout cannot hide stale positions.
  await page.clock.runFor(1500)
  await page.evaluate(() => document.fonts.ready)

  const measure = () =>
    cards.evaluateAll((elements) => {
      const rects = elements.map((element) => element.getBoundingClientRect())
      let overlaps = 0
      for (let i = 0; i < rects.length; i++)
        for (let j = i + 1; j < rects.length; j++) {
          const a = rects[i],
            b = rects[j]
          if (
            Math.min(a.right, b.right) - Math.max(a.left, b.left) > 1 &&
            Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 1
          )
            overlaps++
        }
      const container = elements[0].parentElement.getBoundingClientRect()
      return {
        overlaps,
        width: container.width,
        firstHeight: rects[0].height,
        bottomGap: container.bottom - Math.max(...rects.map((rect) => rect.bottom)),
      }
    })
  await expect.poll(async () => (await measure()).overlaps).toBe(0)
  const before = await measure()
  for (const fontSize of ["24px", "16px"]) {
    await page.evaluate((size) => {
      document.documentElement.style.fontSize = size
    }, fontSize)
    await expect.poll(async () => (await measure()).overlaps).toBe(0)
    await expect.poll(async () => Math.abs((await measure()).bottomGap)).toBeLessThanOrEqual(1)
    const current = await measure()
    expect(current.width).toBe(before.width)
    if (fontSize === "24px") expect(current.firstHeight).toBeGreaterThan(before.firstHeight)
    else expect(current.firstHeight).toBeCloseTo(before.firstHeight)
  }
})
