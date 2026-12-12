import { expect, test } from "@playwright/test"
import { mockPageProps, openPage } from "./helpers"

test.use({ serviceWorkers: "block" })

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
