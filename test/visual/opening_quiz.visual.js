import { expect, test } from "@playwright/test"
import { openPage } from "./helpers"

test.use({ serviceWorkers: "block" })

const authors = [
  { id: "member-1", name: "増田" },
  ...Array.from({ length: 4 }, (_, index) => ({ id: `other-${index + 1}`, name: `その他${index + 1}` })),
]
const articles = authors.map(({ id }, index) => ({
  id: index < 2 ? `visual-article-${index + 1}` : `quiz-article-${index}`,
  authorId: id,
  title: `散歩の話 ${index + 1}`,
  content: `<p>夜の道に、${index + 1}つの明かりが見えた。</p>`,
}))

async function launchQuiz(page) {
  await page.getByRole("button", { name: "これって誰の書き出し？を開く" }).click()
  return page.getByRole("dialog", { name: "これって誰の書き出し？" })
}

test("opening quiz plays five distinct rounds with keyboard, scores once and can replay", async ({
  page,
}, testInfo) => {
  let loads = 0
  await page.route("**/api/app/opening_quiz", (route) => {
    loads += 1
    return route.fulfill({ json: { authors, articles } })
  })
  // Keep the initial draw stable for the snapshots.
  await page.addInitScript(() => {
    Math.random = () => 0
  })
  await openPage(page, "/others")
  expect(loads).toBe(0)
  const dialog = await launchQuiz(page)
  await expect(dialog.getByRole("button", { name: "はじめる" })).toBeVisible()
  await expect(dialog.getByRole("button", { name: "閉じる" })).toHaveCSS("color", "rgb(102, 102, 102)")
  await expect(dialog.getByRole("link", { name: "「書き出し」を読む ↗" })).toHaveAttribute(
    "href",
    "/articles/fo_tkdv5ujt",
  )
  await dialog.locator("img").evaluate((image) => image.decode())
  await expect(dialog).toHaveScreenshot("opening-quiz-start.png")
  await dialog.getByRole("button", { name: "はじめる" }).press("Enter")
  await expect(dialog.getByRole("heading", { name: "第 1 問 / 5" })).toBeFocused()
  expect(loads).toBe(1)

  const choices = dialog.getByRole("group", { name: "誰が書いたと思う？" }).getByRole("button")
  const openings = new Set()
  for (let index = 0; index < 5; index += 1) {
    const opening = await dialog.locator("blockquote").innerText()
    openings.add(opening)
    const article = articles.find(({ content }) => content.includes(opening))
    const correct = authors.find(({ id }) => id === article.authorId)
    await expect(choices).toHaveCount(4)
    const choiceNames = await choices.allTextContents()
    expect(new Set(choiceNames).size).toBe(4)
    expect(choiceNames).toContain(correct.name)
    const choiceName = index === 0 ? correct.name : choiceNames.find((name) => name !== correct.name)
    await expect(dialog.getByText(article.title, { exact: false })).toHaveCount(0)
    await expect(dialog.getByRole("link")).toHaveCount(0)
    if (index === 0) {
      await expect(dialog).toHaveScreenshot("opening-quiz-question.png")
      await page.keyboard.press("Tab")
      await expect(choices.first()).toBeFocused()
      await expect(choices.first()).toHaveCSS("outline-width", "2px")
    }

    const button = dialog.getByRole("button", { name: choiceName, exact: true })
    await button.press("Enter")
    const status = dialog.getByRole("status")
    await expect(status).toContainText(`${index === 0 ? "正解" : "不正解 正解は"} ${correct.name}`)
    await button.press("Enter")
    await dialog.getByRole("button", { name: correct.name, exact: true }).dispatchEvent("click")
    await expect(status).toContainText(`${index === 0 ? "正解" : "不正解 正解は"} ${correct.name}`)
    await expect(dialog.getByRole("link", { name: "記事を読む ↗" })).toHaveAttribute("href", `/articles/${article.id}`)
    if (index === 1) await expect(dialog).toHaveScreenshot("opening-quiz-answer.png")
    await dialog.getByRole("button", { name: index === 4 ? "結果を見る" : "次の問題 →" }).click()
    await expect(page).toHaveURL(/\/others$/)
  }

  expect(openings.size).toBe(5)
  await expect(dialog.getByRole("heading", { name: "5問中 1問正解" })).toBeFocused()
  await expect(dialog.getByRole("link")).toHaveCount(5)
  await expect(dialog).toHaveScreenshot("opening-quiz-result.png")
  await dialog.getByRole("button", { name: "もう一度" }).click()
  await expect(dialog.getByRole("heading", { name: "第 1 問 / 5" })).toBeFocused()
  await expect(dialog.getByRole("link")).toHaveCount(0)
  expect(loads).toBe(1)

  await page.setViewportSize({ width: 320, height: 844 })
  await expect(dialog.getByRole("heading", { name: "これって誰の書き出し？" })).toHaveCSS("font-size", "20px")
  await expect(choices.first()).toHaveCSS("min-height", "44px")
  const [first, second] = await Promise.all([0, 1].map((index) => choices.nth(index).boundingBox()))
  expect(first.x).toBe(second.x)
  expect(first.x + first.width).toBeLessThanOrEqual(320)
  expect(second.y).toBeGreaterThanOrEqual(first.y + first.height)

  await choices.filter({ hasNotText: "増田" }).first().click()
  await expect(dialog.getByRole("status")).toContainText("不正解 正解は 増田")
  if (testInfo.project.name === "mobile") await expect(dialog).toHaveScreenshot("opening-quiz-answer-narrow.png")
  await dialog.getByRole("link", { name: "記事を読む ↗" }).click()
  await expect(page).toHaveURL(/\/articles\/visual-article-1$/)
})

test("opening quiz retries a failed load and blocks a pool with too few playable articles", async ({ page }) => {
  let loads = 0
  const firstLoad = Promise.withResolvers()
  await page.route("**/api/app/opening_quiz", async (route) => {
    loads += 1
    if (loads === 1) {
      await firstLoad.promise
      return route.fulfill({ status: 500 })
    }
    return route.fulfill({ json: { authors, articles: articles.slice(0, 4) } })
  })
  await openPage(page, "/others")
  const dialog = await launchQuiz(page)
  try {
    await expect(dialog.getByRole("status", { name: "これって誰の書き出し？を読み込み中" })).toBeVisible()
    await expect(dialog).toHaveCSS("background-color", "rgb(255, 255, 255)")
    await expect(dialog).toHaveCSS("background-image", "none")
  } finally {
    firstLoad.resolve()
  }
  await expect(dialog.getByRole("alert")).toContainText("問題を読み込めませんでした。")
  await dialog.getByRole("button", { name: "再試行" }).click()
  await expect(dialog.getByRole("status")).toHaveText("公開中の出題対象が足りないため、クイズを開始できません。")
  await expect(dialog.getByRole("button", { name: "はじめる" })).toHaveCount(0)
})
