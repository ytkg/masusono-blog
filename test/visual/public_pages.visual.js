import { expect, test } from "@playwright/test"
import { expectNoPageOverflow, mockExternalAssets, mockPageProps, scrollToHomeBeginnings, waitForClientReady } from "./helpers"

test.beforeEach(async ({ page }, testInfo) => {
  const stableSentenceOrder = ["home calendar", "home beginnings", "article focus sentence"].includes(testInfo.title)
  await page.addInitScript((stableOrder) => {
    let seed = 12345
    Math.random = () => {
      if (stableOrder) return 0.5

      seed = (seed * 16807) % 2147483647
      return (seed - 1) / 2147483646
    }
  }, stableSentenceOrder)
})

test.afterEach(async ({ page }) => {
  await page.unrouteAll({ behavior: "wait" })
})

async function openPage(page, path, status = 200) {
  await mockExternalAssets(page)
  const response = await page.goto(path)
  expect(response?.status()).toBe(status)
  await page.locator("main").waitFor()
  await page.evaluate(() => document.fonts.ready)
  await page
    .locator("img:visible")
    .evaluateAll((images) => Promise.all(images.map((image) => image.decode().catch(() => {}))))
}

async function screenshot(page, name) {
  await expect(page).toHaveScreenshot(`${name}.png`)
}

async function checkAuxiliaryButton(page, button) {
  await expect(button).toHaveCSS("width", "44px")
  await expect(button).toHaveCSS("height", "44px")
  await expect(button).toHaveCSS("color", "rgb(102, 102, 102)")
  await expect(button).toHaveCSS("opacity", "1")
  await expect(button.locator("svg")).toHaveCSS("font-size", "20px")
  await page.keyboard.press("Tab")
  await button.focus()
  await expect(button).toHaveCSS("outline-color", "rgb(0, 0, 0)")
  await expect(button).toHaveCSS("outline-style", "solid")
  await expect(button).toHaveCSS("outline-width", "2px")
  await expect(button).toHaveCSS("outline-offset", "2px")
  await button.hover()
  await expect(button).toHaveCSS("background-color", "rgb(245, 245, 245)")
}

async function expectSectionHeading(heading, marginBottom = "16px") {
  await expect(heading).toHaveCSS("font-size", "20px")
  await expect(heading).toHaveCSS("font-weight", "700")
  await expect(heading).toHaveCSS("line-height", "25px")
  await expect(heading).toHaveCSS("margin-bottom", marginBottom)
}

async function expectPageHeading(page, name) {
  const heading = page.getByRole("heading", { name, level: 1, exact: true })
  await expect(heading).toHaveCSS("font-size", "24px")
  await expect(heading).toHaveCSS("font-weight", "700")
  await expect(heading).toHaveCSS("line-height", "30px")
  await expect(heading).toHaveCSS("letter-spacing", "normal")
  const layout = await heading.evaluate((element) => {
    const title = element.getBoundingClientRect()
    const content = element.nextElementSibling.getBoundingClientRect()
    return { gap: content.top - title.bottom, width: element.clientWidth, scrollWidth: element.scrollWidth }
  })
  expect(layout.gap).toBe(24)
  expect(layout.scrollWidth).toBeLessThanOrEqual(layout.width)
}

test("home sections and standalone article list", async ({ page }) => {
  await openPage(page, "/")
  await expect(page.getByRole("region", { name: "新着" })).toBeVisible()
  const headings = page.locator("#home > section > div > :is(h1, h2)")
  await expect(headings).toHaveText(["よりぬき", "新着", "こよみ", "書き出し"])
  await expect(page.getByRole("tablist")).toHaveCount(0)
  const dividersMatchHeader = await page.locator("#home > section + section").evaluateAll((sections) => {
    const header = document.querySelector("header")
    const headerBounds = header.getBoundingClientRect()
    const headerStyle = getComputedStyle(header)
    return sections.every((section) => {
      const bounds = section.getBoundingClientRect()
      const style = getComputedStyle(section)
      return bounds.left === headerBounds.left && bounds.right === headerBounds.right &&
        style.borderTopWidth === headerStyle.borderBottomWidth &&
        style.borderTopColor === headerStyle.borderBottomColor
    })
  })
  expect(dividersMatchHeader).toBe(true)
  await expectNoPageOverflow(page)
  await expect(page.getByRole("heading", { name: "思い込み" })).toBeVisible()
  const titleTopGap = (heading) => heading.evaluate((element) => {
    return element.getBoundingClientRect().top - document.querySelector("header").getBoundingClientRect().bottom
  })
  const editorialTopGap = await titleTopGap(page.getByRole("heading", { name: "よりぬき", level: 1 }))
  await screenshot(page, "home-feed")
  await page.getByRole("link", { name: "すべての記事を見る" }).click()
  await expect(page).toHaveURL(/\/articles$/)
  const articlesHeading = page.getByRole("heading", { name: "記事", exact: true, level: 1 })
  await expect(articlesHeading).toBeVisible()
  expect(await titleTopGap(articlesHeading)).toBe(editorialTopGap)
  await expect(page.getByRole("tab")).toHaveCount(0)
  await page.mouse.move(0, 0)
  await screenshot(page, "articles-feed")
  await page.goBack()
  await expect(page.getByRole("region", { name: "新着" })).toBeVisible()
})

test("home editorial picks and article navigation", async ({ page }) => {
  await openPage(page, "/")
  const panel = page.getByRole("region", { name: "よりぬき" })
  const theme = panel.getByRole("heading", { name: "思い込み" })
  await expect(theme).toBeVisible()
  await expect(panel.getByRole("heading", { level: 3 })).toHaveCount(2)
  const introduction = panel.getByText(/^大人になったらできるはずだったこと。/)
  const article = panel.getByRole("heading", { name: "思ってたんと違う。" })
  await expect(introduction).toBeVisible()
  expect((await theme.boundingBox()).y).toBeLessThan((await introduction.boundingBox()).y)
  expect((await introduction.boundingBox()).y).toBeLessThan((await article.boundingBox()).y)
  await expect(article.getByRole("link")).toHaveAttribute("href", "/articles/1us1swtyc")
  await panel.getByRole("link", { name: "思ってたんと違う。" }).click()
  await expect(page).toHaveURL(/\/articles\/1us1swtyc$/)
  await page.goBack()
  await expect(panel.getByRole("heading", { name: "思い込み" })).toBeVisible()
})

async function scrollHomeSection(page, section) {
  await expect(page.getByRole("heading", { name: "思い込み" })).toBeVisible()
  await expect(page.getByTestId("sentence-feed")).toBeVisible()
  await section.evaluate((element) => {
    const headerHeight = document.querySelector("header").getBoundingClientRect().height
    window.scrollTo({ top: window.scrollY + element.getBoundingClientRect().top - headerHeight - 12, behavior: "instant" })
  })
}

test("home calendar", async ({ page }) => {
  await page.clock.setFixedTime(new Date("2026-01-12T12:00:00+09:00"))
  await openPage(page, "/")
  await scrollToHomeBeginnings(page)
  const day = page.getByRole("button", { name: /^1月12日、記事/ })
  await expect(day).toHaveAttribute("aria-pressed", "false")
  await expect(day).toHaveAttribute("aria-current", "date")
  await expect(page.getByRole("button", { name: "1月1日、記事0件" })).toBeDisabled()
  const calendar = page.getByRole("region", { name: "こよみ" })
  await expect(calendar.getByText("0件", { exact: true })).toHaveCount(0)
  await expect(day.getByText("1件", { exact: true })).toBeVisible()
  await scrollHomeSection(page, calendar)
  await screenshot(page, "home-calendar-collapsed")
  await day.focus()
  await page.keyboard.press("Enter")
  await expect(day).toHaveAttribute("aria-pressed", "true")
  const dateHeading = page.getByRole("heading", { name: "1月12日", exact: true })
  await expect(dateHeading).toBeVisible()
  await scrollHomeSection(page, calendar)
  await screenshot(page, "home-calendar")
  const otherDay = page.getByRole("button", { name: /^1月15日、記事/ })
  await otherDay.click()
  await expect(day).toHaveAttribute("aria-pressed", "false")
  await expect(otherDay).toHaveAttribute("aria-pressed", "true")
  await scrollHomeSection(page, calendar)
  await screenshot(page, "home-calendar-selected")
  await page.getByRole("button", { name: "翌月" }).click()
  await expect(dateHeading).not.toBeVisible()
  await expect(page.getByRole("button", { name: /^2月29日、記事/ })).toBeVisible()
})

test("home beginnings", async ({ page }) => {
  await openPage(page, "/")
  await scrollToHomeBeginnings(page)
  await expect(page.locator(".sentence-card").first()).toBeVisible()
  await scrollHomeSection(page, page.getByRole("region", { name: "書き出し" }))
  await screenshot(page, "home-beginnings")
})

test("others launcher columns adapt to narrow screens", async ({ page }) => {
  await openPage(page, "/others")
  const buttons = page.locator("#others button")
  await expect(buttons).toHaveCount(9)
  for (const [width, columns] of [
    [390, 5],
    [320, 4],
  ]) {
    await page.setViewportSize({ width, height: 844 })
    const boxes = await Promise.all((await buttons.all()).map((button) => button.boundingBox()))
    for (let index = 1; index < columns; index += 1) {
      expect(Math.abs(boxes[index].y - boxes[0].y)).toBeLessThan(1)
      if (index > 1) {
        expect(Math.abs(boxes[index].x - boxes[index - 1].x - (boxes[1].x - boxes[0].x))).toBeLessThan(1)
      }
    }
    if (columns === 4) expect(boxes[4].y).toBeGreaterThan(boxes[0].y)
    await expectNoPageOverflow(page)
  }
})

for (const [name, path, heading] of [
  ["about", "/about", "「増田とその他！」について"],
  ["others", "/others", "増田とその他のその他！"],
  ["authors", "/authors", "著者"],
  ["author-detail", "/authors/visual-author-1", "増田愛美"],
  ["numbers", "/numbers", "数字でわかる、増田とその他！"],
  ["article-detail", "/articles/visual-article-1", "週末の散歩で見つけたもの"],
]) {
  test(name, async ({ page }) => {
    await openPage(page, path)
    await expect(page.getByRole("heading", { name: heading, exact: true }).first()).toBeVisible()
    if (["about", "others", "authors", "numbers"].includes(name)) {
      await expectPageHeading(page, heading)
    }
    if (name === "numbers") {
      const table = page.getByRole("table", { name: "対象別の記事の指標" })
      await expect(table.getByRole("columnheader")).toHaveText(["", "記事数", "文字数", "平均文字数"])
      await expect(table.getByRole("rowheader")).toHaveText(["全体", "増田愛美", "チャーリー"])
      await expectNoPageOverflow(page)
    }
    if (name === "others") {
      await waitForClientReady(page)
      await expect(page.getByText("増田RUN 2", { exact: true })).toBeVisible()
      await expect(page.getByRole("button", { name: "スロットを開く" })).toHaveCount(0)
      for (const button of ["増田RUN 2を開く", "これって誰の書き出し？を開く", "設定を開く", "管理を開く"]) {
        await expect(page.getByRole("button", { name: button })).toBeVisible()
      }
    }
    if (name === "authors") {
      for (const link of await page.getByRole("link", { name: /の記事を読む$/ }).all()) {
        const widths = await link.evaluate((element) => {
          const text = document.createRange()
          text.selectNodeContents(element)
          return [element.getBoundingClientRect().width, text.getBoundingClientRect().width]
        })
        expect(Math.abs(widths[0] - widths[1])).toBeLessThan(1)
      }
    }
    await screenshot(page, name)
  })
}

test.describe("author profiles", () => {
  test.use({ serviceWorkers: "block" })

  test("name-only reading link alignment", async ({ page }) => {
    await mockPageProps(page, "/authors", (props) => {
      props.authors = [{ id: "name-only", name: "その他5" }]
    })
    await openPage(page, "/authors")
    const profile = page.getByTestId("author-list-profile")
    const link = profile.getByRole("link", { name: "その他5の記事を読む" })
    const profileBox = await profile.boundingBox()
    const linkBox = await link.boundingBox()
    const contentRight = profileBox.x + profileBox.width
    expect(Math.abs(linkBox.x + linkBox.width - contentRight)).toBeLessThan(1)
    await screenshot(page, "authors-name-only")
  })

  test("long profiles and missing images", async ({ page }) => {
    const title = "日常の発見を記録する人".repeat(8)
    const bio = "散歩と食事が好きです。気になった出来事を、肩の力を抜いて書いています。".repeat(6)
    for (const path of ["/authors", "/authors/visual-author-1", "/authors/visual-author-2"]) {
      await mockPageProps(page, path, (props) => {
        const author = props.authors?.find(({ id }) => id === "visual-author-1") ?? props.author
        if (author.id === "visual-author-1") Object.assign(author, { title, bio, imageUrl: "/icons/icon-512.png" })
      })
    }
    for (const [name, path] of [
      ["list", "/authors"],
      ["detail", "/authors/visual-author-1"],
    ]) {
      await openPage(page, path)
      const image = page.locator("main img").first()
      await expect(image).toHaveCSS("width", page.viewportSize().width < 600 ? "112px" : "128px")
      const label = page.getByText(title, { exact: true })
      await expect(label).toHaveCSS("font-size", "13px")
      await expect(label).toHaveCSS("font-weight", "700")
      const imageBox = await image.boundingBox()
      const labelBox = await label.boundingBox()
      expect(labelBox.y - (imageBox.y + imageBox.height)).toBe(page.viewportSize().width < 600 ? 10 : 12)
      const nameHeading = page.getByRole("heading", { name: "増田愛美", exact: true }).first()
      await expect(nameHeading).toHaveCSS("font-size", "24px")
      await expect(nameHeading).toHaveCSS("font-weight", "700")
      const bioText = page.getByText(bio, { exact: true })
      await expect(bioText).toHaveCSS("font-size", "16px")
      await expect(bioText).toHaveCSS("line-height", "30.4px")
      if (name === "list") {
        const headingBox = await page.getByRole("heading", { name: "著者", level: 1 }).boundingBox()
        const bioBox = await bioText.boundingBox()
        expect(bioBox.x).toBeCloseTo(headingBox.x)
        expect(bioBox.width).toBeCloseTo(headingBox.width)
      }
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(page.viewportSize().width)
      await expect.soft(page).toHaveScreenshot(`author-profile-long-${name}.png`)
    }
    await openPage(page, "/authors/visual-author-2")
    await expect(page.locator("main img")).toHaveCount(0)
    await expect(page.getByRole("heading", { name: "チャーリー", level: 1 })).toBeVisible()
    await expect.soft(page).toHaveScreenshot("author-profile-no-image.png")
    await openPage(page, "/authors")
    await page.getByRole("link", { name: "増田愛美の記事を読む", exact: true }).click()
    await expect(page).toHaveURL(/\/authors\/visual-author-1$/)
    await expect(page.getByText(title, { exact: true })).toBeVisible()
    await expect(page.getByText(bio, { exact: true })).toBeVisible()
    await expect(page.locator("main img").first()).toHaveAttribute("src", "/icons/icon-512.png")
    await openPage(page, "/authors")
    await page.getByRole("link", { name: "チャーリーの記事を読む", exact: true }).click()
    await expect(page).toHaveURL(/\/authors\/visual-author-2$/)
    await expect(page.getByRole("heading", { name: "投稿", exact: true })).toBeVisible()
  })
})

test("search suggestions", async ({ page }) => {
  await openPage(page, "/search")
  for (const name of ["著者から探す", "タグから探す", "読了目安から探す"]) {
    await expectSectionHeading(page.getByRole("heading", { name, level: 2 }), "12px")
  }
  await screenshot(page, "search-suggestions")
})

test("search results", async ({ page }) => {
  await openPage(page, "/search?q=散歩")
  await expect(page.getByRole("link", { name: "週末の散歩で見つけたもの" })).toBeVisible()
  await screenshot(page, "search-results")
  const menu = page.getByRole("button", { name: "記事メニューを開く" }).first()
  await checkAuxiliaryButton(page, menu)
  await menu.click()
  await expect(page.getByRole("menuitem", { name: "記事URLをコピー" })).toBeVisible()
  await expect(page.getByRole("menuitem", { name: "記事全文をコピー" })).toBeVisible()
  await screenshot(page, "article-copy-menu")
  await page.evaluate(() => {
    Object.defineProperty(navigator, "clipboard", {
      configurable: true,
      value: {
        writeText: async (text) => {
          window.copiedArticleText = text
        },
      },
    })
  })
  await page.getByRole("menuitem", { name: "記事全文をコピー" }).click()
  await expect(page.getByText("記事全文をコピーしました")).toBeVisible()
  const copiedText = await page.evaluate(() => window.copiedArticleText)
  expect(copiedText).toContain("週末の散歩で見つけたもの")
  expect(copiedText).not.toContain("<p>")
  await page.getByRole("button", { name: "Close", exact: true }).click()
  const clear = page.getByRole("button", { name: "検索語をクリア" })
  await checkAuxiliaryButton(page, clear)
  await expect(page.locator(".MuiInputBase-root")).toHaveCSS("height", "40px")
  await clear.click()
  await expect(page.getByRole("textbox", { name: "記事を検索" })).toHaveValue("")
})

test.describe("article titles", () => {
  test.use({ serviceWorkers: "block" })

  test("long article title wraps in list and detail", async ({ page }) => {
    const title = "週末の散歩で見つけたもの".repeat(5) + "LongUnbrokenArticleTitle".repeat(4)
    await mockPageProps(page, "/", (props) => {
      props.articles.find(({ id }) => id === "visual-article-1").title = title
    })
    await mockPageProps(page, "/articles/visual-article-1", (props) => {
      props.article.title = title
    })
    await openPage(page, "/")
    const listTitle = page.getByRole("heading", { name: title, level: 3 })
    await expect(listTitle).toHaveCSS("font-size", "20px")
    await expect(listTitle).toHaveCSS("line-height", "25px")
    await screenshot(page, "article-title-long-list")
    await page.getByRole("link", { name: title, exact: true }).click()
    await expect(page).toHaveURL(/\/articles\/visual-article-1$/)
    const detailTitle = page.getByRole("heading", { name: title, level: 1 })
    await expect(detailTitle).toHaveCSS("font-size", "24px")
    await expect(detailTitle).toHaveCSS("line-height", "30px")
    await expect(detailTitle).toHaveCSS("margin-bottom", "0px")
    await expect(page.getByTestId("article-tags")).toHaveCSS("margin-top", "12px")
    await expect(page.getByTestId("article-tags")).toHaveCSS("margin-bottom", "12px")
    await expect(detailTitle).toHaveCSS("font-weight", "700")
    await expect(detailTitle).toHaveCSS("letter-spacing", "normal")
    await expect(detailTitle).toHaveCSS("overflow-wrap", "anywhere")
    const box = await detailTitle.boundingBox()
    expect(box.height).toBeGreaterThan(30)
    expect(box.x + box.width).toBeLessThanOrEqual(page.viewportSize().width)
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(page.viewportSize().width)
    await screenshot(page, "article-title-long-detail")
  })
})

for (const [name, button] of [
  ["masuda-run", "増田RUN 2を開く"],
  ["masuda-tataki", "増田たたきを開く"],
  ["settings", "設定を開く"],
  ["tanaka-diary", "田中の日記帳を開く"],
]) {
  test(name, async ({ page }) => {
    if (name === "settings") {
      await page.context().addCookies([{ name: "user_id", value: "11111111-1111-4111-8111-111111111111", url: "http://localhost:3000" }])
    }
    await openPage(page, "/others")
    await page.getByRole("button", { name: button }).click()
    await expect(page.getByTestId("app-content")).toHaveAttribute("aria-hidden", "false")
    const title = page.getByRole("dialog").getByRole("heading", { level: 2 }).first()
    await expect(title).toHaveCSS("font-size", "24px")
    await expect(title).toHaveCSS("font-weight", "700")
    await expect(title).toHaveCSS("line-height", "30px")
    if (name === "settings") {
      for (const label of ["表示名", "新着記事の通知"]) {
        const item = page.getByRole("dialog").getByText(label, { exact: true })
        await expect(item).toHaveCSS("font-size", "14px")
        await expect(item).toHaveCSS("font-weight", "700")
        await expect(item).toHaveCSS("line-height", "21px")
        await expect(item).toHaveCSS("letter-spacing", "normal")
      }
    }
    if (name === "masuda-run") {
      await expect(page.getByRole("button", { name: "スタート", exact: true })).toBeVisible()
      await page.getByRole("button", { name: "ランキング", exact: true }).click()
      const rankings = page.getByRole("table", { name: "増田RUN 2ランキング" })
      await expect(rankings).toBeVisible()
      await expect(rankings.getByRole("row", { name: /増田愛美/ })).toBeVisible()
      await screenshot(page, "run-rankings")
      await page.getByRole("button", { name: "タイトルに戻る" }).click()
    }
    if (name === "tanaka-diary") {
      await expect(page.getByRole("dialog", { name: "田中の日記帳" }).getByText("乞うご期待！")).toBeVisible()
    }
    await screenshot(page, name)
    const close = page.getByRole("button", { name: "閉じる", exact: true })
    await checkAuxiliaryButton(page, close)
    await close.click()
    await expect(page.getByRole("dialog")).not.toBeVisible()
    await expect(page.getByRole("button", { name: button })).toBeFocused()
  })
}

test("not found", async ({ page }) => {
  await openPage(page, "/articles/visual-missing", 404)
  await expect(page.getByRole("heading", { name: "ページが見つかりません" })).toBeVisible()
  await expectPageHeading(page, "ページが見つかりません")
  await screenshot(page, "not-found")
  await page.getByRole("link", { name: "ホームに戻る" }).click()
  await expect(page.getByRole("region", { name: "新着" })).toBeVisible()
})

async function openAdmin(page) {
  await openPage(page, "/others")
  await page.getByRole("button", { name: "管理を開く" }).click()
  await expect(page.getByTestId("app-content")).toHaveAttribute("aria-hidden", "false")
}

async function loginAdmin(page) {
  await openAdmin(page)
  await page.getByRole("textbox", { name: "ユーザー名" }).fill("visual-owner")
  await page.getByLabel("パスワード").fill("visual-password")
  await page.getByRole("button", { name: "ログイン", exact: true }).click()
  await expect(page.getByRole("button", { name: "メディア一覧へ" })).toBeVisible()
}

async function openAdminMedia(page) {
  await loginAdmin(page)
  await page.getByRole("button", { name: "メディア一覧へ" }).click()
  await expect(page.getByRole("button", { name: "icon-512.pngの詳細を表示" })).toBeVisible()
  await page
    .getByTestId("app-content")
    .locator("img")
    .evaluateAll((images) => Promise.all(images.map((image) => image.decode())))
}

test("admin login", async ({ page }) => {
  await openAdmin(page)
  await expect(page.getByRole("heading", { name: "ログイン" })).toBeVisible()
  await screenshot(page, "admin-login")
})

test("admin dashboard", async ({ page }) => {
  await loginAdmin(page)
  await screenshot(page, "admin-dashboard")
})

test.describe("admin articles", () => {
  test.use({ serviceWorkers: "block" })

  test("list and filters", async ({ page }) => {
    await page.route("**/api/app/management/articles?*", (route) =>
      route.fulfill({
        json: {
          articles: [
            { id: "published", title: "公開中の記事", status: "PUBLISH", updated_at: "2026-01-02T00:00:00Z" },
            { id: "draft", title: "下書きの記事", status: "DRAFT", updated_at: "2026-01-01T00:00:00Z" },
          ],
          total_count: 3,
          page: 1,
          has_more: true,
        },
      }),
    )
    await loginAdmin(page)
    await page.getByRole("button", { name: "記事一覧へ" }).click()
    await expect(page.getByText("公開中の記事", { exact: true })).toBeVisible()
    await expect(page.getByRole("combobox", { name: "公開状態" })).toBeVisible()
    await expect(page.getByRole("button", { name: "もっと見る" })).toBeVisible()
    await screenshot(page, "admin-articles")
  })
})

test("admin media", async ({ page }) => {
  await openAdminMedia(page)
  await screenshot(page, "admin-media")
})

test("admin media detail", async ({ page }) => {
  await openAdminMedia(page)
  await page.getByRole("button", { name: "icon-512.pngの詳細を表示" }).click()
  await expect(page.getByRole("dialog", { name: "icon-512.png" })).toBeVisible()
  await expect(page.getByText("画像サイズ: 512 × 512 px")).toBeVisible()
  await screenshot(page, "admin-media-detail")
  await page.getByRole("button", { name: "メディア詳細を閉じる" }).click()
  await expect(page.getByRole("dialog", { name: "icon-512.png" })).not.toBeVisible()
  await expect(page.getByRole("button", { name: "icon-512.pngの詳細を表示" })).toBeFocused()
  await expect(page.getByRole("dialog", { name: "管理", exact: true })).toBeVisible()
})

test("collapsed excerpts do not request body images", async ({ page }) => {
  let imageRequests = 0
  page.on("request", (request) => {
    if (request.url().endsWith("/excerpt-image.webp")) imageRequests += 1
  })
  await page.route("**/excerpt-image.webp", (route) => route.fulfill({ path: "app/frontend/assets/logo.webp" }))
  await mockPageProps(page, "/", (props) => {
    props.articles[0].content = props.articles[0].content.replace(
      "駅を出て、いつもと違う道を歩きました。",
      '駅を出て、いつもと違う道を歩きました。<img src="/excerpt-image.webp" alt="本文画像">',
    )
  })

  await openPage(page, "/")
  await page.waitForLoadState("networkidle")
  expect(imageRequests).toBe(0)
  await expect(page.getByRole("img", { name: "本文画像" })).toHaveCount(0)

  await page.getByRole("button", { name: "続きを読む", exact: true }).first().click()
  await expect(page.getByRole("img", { name: "本文画像" })).toBeVisible()
  await expect.poll(() => imageRequests).toBe(1)
})

test("article body spacing and expansion", async ({ page }) => {
  await mockPageProps(page, "/", (props) => {
    const article = props.articles.find(({ id }) => id === "visual-article-1")
    article.content = article.content.replace(
      "駅を出て、いつもと違う道を歩きました。",
      "駅を出て、いつもと違う道を歩きました。".repeat(6),
    )
  })
  await openPage(page, "/")
  const shortBody = page.getByTestId("article-body-html").last()
  await expect(shortBody).toHaveCSS("font-size", "16px")
  await expect(shortBody).toHaveCSS("line-height", "28.8px")
  await expect(shortBody.locator("p").last()).toHaveCSS("margin-bottom", "0px")
  const expand = page.getByRole("button", { name: "続きを読む", exact: true }).first()
  await expect(expand).toBeVisible()
  await expect(expand).toHaveCSS("font-size", "12px")
  await expect(expand).toHaveCSS("height", "18px")
  await expect(expand).toHaveCSS("padding", "0px")
  await expect(expand).toHaveCSS("border-width", "0px")
  await expect(page.getByRole("region", { name: "新着" }).locator("p").filter({ hasText: /駅を出て.*…$/ })).toHaveCSS("line-height", "28.8px")
  await screenshot(page, "article-body-collapsed")
  await expand.click()
  const expandedBody = page.getByTestId("article-body-html").first()
  await expect(expandedBody).toHaveCSS("line-height", "28.8px")
  await expect(expandedBody).toHaveCSS("letter-spacing", "normal")
  await expect(expandedBody.locator("p").first()).toHaveCSS("margin-bottom", "16px")
  await expect(expandedBody.locator("p").last()).toHaveCSS("margin-bottom", "0px")
  await screenshot(page, "article-body-expanded")
  await page.getByRole("button", { name: "閉じる", exact: true }).click()
  await expect(expand).toBeVisible()
})

for (const state of ["input", "save", "notification"]) {
  test(`settings ${state} error`, async ({ page }) => {
    await page.context().addCookies([{ name: "user_id", value: "11111111-1111-4111-8111-111111111111", url: "http://localhost:3000" }])
    await page.route("**/api/app/users.json", (route) => route.fulfill({ status: 500, body: "{}" }))
    await page.addInitScript(() => {
      Object.defineProperty(window, "Notification", {
        value: {
          permission: "default",
          requestPermission: async () => {
            throw new Error("Test failure")
          },
        },
      })
      Object.defineProperty(navigator, "serviceWorker", {
        value: {
          register: async () => ({}),
          ready: Promise.resolve({ pushManager: { getSubscription: async () => null } }),
        },
      })
      window.PushManager = function () {}
    })
    await openPage(page, "/others")
    await page.getByRole("button", { name: "設定を開く" }).click()
    await expect(page.getByTestId("app-content")).toHaveAttribute("aria-hidden", "false")
    if (state === "notification") {
      await page.getByRole("switch", { name: "新着記事の通知" }).click()
      await expect(page.getByRole("alert")).toContainText("通知設定の更新に失敗しました")
    } else {
      await page.getByRole("button", { name: "変更", exact: true }).click()
      await page.getByRole("textbox", { name: "表示名" }).fill(state === "input" ? " " : "新しい名前")
      await page.getByRole("button", { name: "保存", exact: true }).click()
      await expect(page.getByRole("alert")).toContainText(
        state === "input" ? "表示名を入力してください" : "表示名の保存に失敗しました",
      )
    }
    const alert = page.getByRole("alert")
    const target =
      state === "input"
        ? page.getByRole("textbox", { name: "表示名" })
        : state === "save"
          ? page.getByRole("button", { name: "保存", exact: true })
          : page.getByRole("switch", { name: "新着記事の通知" })
    const targetBox = await target.evaluate((element, state) => {
      const row =
        state === "input"
          ? element.closest(".MuiInputBase-root")
          : state === "notification"
            ? element.closest(".MuiSwitch-root").parentElement
            : element.parentElement.parentElement
      const { y, height } = row.getBoundingClientRect()
      return { y, height }
    }, state)
    const alertBox = await alert.boundingBox()
    expect(alertBox.y - (targetBox.y + targetBox.height)).toBeCloseTo(8, 0)
    expect(alertBox.x + alertBox.width).toBeLessThanOrEqual(page.viewportSize().width)
    await screenshot(page, `settings-${state}-error`)
  })
}

test("numbers trend", async ({ page }) => {
  await openPage(page, "/numbers")
  const chart = page.getByTestId("numbers-trend")
  await expectSectionHeading(chart.getByRole("heading", { name: "推移", level: 2 }), "0px")
  const gaps = await page.evaluate(() => {
    const heading = (name) => [...document.querySelectorAll("h2")].find((element) => element.textContent === name)
    return {
      metrics:
        document.querySelector("table").getBoundingClientRect().top - heading("集計").getBoundingClientRect().bottom,
      trend:
        document.querySelector('[data-testid="trend-date-grid-line"]').getBoundingClientRect().top -
        heading("推移").getBoundingClientRect().bottom,
    }
  })
  expect(gaps.metrics).toBeCloseTo(12, 0)
  expect(gaps.trend).toBeCloseTo(gaps.metrics, 0)
  await chart.scrollIntoViewIfNeeded()
  await expect(chart.getByTestId("trend-line-totalArticles")).not.toHaveAttribute("stroke-dasharray")
  await expect(chart.getByTestId("trend-line-totalChars")).not.toHaveAttribute("stroke-dasharray")
  await expect(chart.getByText("'26/01/12", { exact: true })).toHaveAttribute("font-size", "12")
  await page.addStyleTag({ content: "header, nav { visibility: hidden !important; }" })
  await expect(chart.getByText("総記事数", { exact: true })).toHaveCSS("color", "rgb(102, 102, 102)")
  await expect(chart.getByText("総記事数", { exact: true })).toHaveCSS("font-size", "14px")
  await expect(chart).toHaveScreenshot("numbers-trend.png")
})

test("numbers trend selection", async ({ page }, testInfo) => {
  await openPage(page, "/numbers")
  const chart = page.getByTestId("numbers-trend")
  const graph = chart.getByRole("img", { name: "総記事数、総文字数の7日間移動平均" })
  // Element screenshots expand a short viewport, which can clear mouse selection.
  if (testInfo.project.name === "desktop") {
    const viewport = page.viewportSize()
    const chartBox = await chart.boundingBox()
    await page.setViewportSize({ ...viewport, height: Math.max(viewport.height, Math.ceil(chartBox.height) + 32) })
  }
  await chart.scrollIntoViewIfNeeded()
  await page.addStyleTag({ content: "header, nav { visibility: hidden !important; }" })
  const box = await graph.boundingBox()
  const first = { x: box.x + box.width * 0.1, y: box.y + box.height * 0.6 }
  const last = { x: box.x + box.width * 0.9, y: first.y }
  const values = chart.getByRole("status")

  if (testInfo.project.name === "mobile") {
    await page.touchscreen.tap(first.x, first.y)
  } else {
    await page.mouse.move(first.x, first.y)
  }
  await expect(values).toContainText("2026/01/12")
  await expect(values).toContainText("36 字")

  if (testInfo.project.name === "mobile") {
    const session = await page.context().newCDPSession(page)
    await session.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [first] })
    await session.send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: [last] })
    await session.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] })
    await session.detach()
  } else {
    await page.mouse.move(last.x, last.y)
  }
  await expect(values).toContainText("2026/01/15")
  await expect(values).toContainText("2 本")
  await expect(values).toContainText("96 字")
  await expect(chart.getByTestId("trend-selected-date")).toHaveCount(1)
  await expect(chart).toHaveScreenshot("numbers-trend-selected.png")
  await expectNoPageOverflow(page)

  if (testInfo.project.name === "desktop") {
    await page.mouse.move(0, 0)
    await expect(values).toHaveCount(0)
    await page.keyboard.press("Tab")
    await graph.focus()
    await expect(values).toContainText("2026/01/15")
    await graph.press("ArrowLeft")
    await expect(values).toContainText("2026/01/14")
    await graph.press("Home")
    await expect(values).toContainText("2026/01/12")
    await graph.press("Escape")
    await expect(values).toHaveCount(0)
    await graph.press("Tab")
    await expect(graph).not.toBeFocused()
    await expect(values).toHaveCount(0)
  }
})

for (const state of ["success", "error"]) {
  test(`copy ${state}`, async ({ page }) => {
    await page.clock.install()
    await page.addInitScript((state) => {
      Object.defineProperty(navigator, "clipboard", {
        value: {
          writeText: async () => {
            if (state === "error") throw new Error("denied")
          },
        },
      })
    }, state)
    await openPage(page, "/articles/visual-article-1")
    await page.getByRole("button", { name: "記事メニューを開く" }).first().click()
    await page.getByRole("menuitem", { name: "記事URLをコピー" }).click()
    await expect(page.getByRole("alert")).toContainText(state === "success" ? "完了" : "失敗")
    await page.clock.fastForward(300)
    await expect.poll(async () => {
      const navigation = await page.getByRole("navigation", { name: "メインナビゲーション" }).boundingBox()
      const notice = await page.getByRole("alert").boundingBox()
      return Math.round(navigation.y - (notice.y + notice.height))
    }).toBe(8)
    await screenshot(page, `copy-${state}`)
    await page.clock.fastForward(3200)
    if (state === "error") {
      await expect(page.getByRole("alert")).toBeVisible()
      await page.getByRole("button", { name: "閉じる", exact: true }).click()
      await expect(page.getByRole("alert")).not.toBeVisible()
    } else {
      await expect(page.getByRole("alert")).not.toBeVisible({ timeout: 5000 })
    }
  })
}

for (const state of ["empty", "error"]) {
  test(`rankings ${state}`, async ({ page }) => {
    await page.addInitScript((state) => {
      const originalFetch = window.fetch
      window.fetch = (url, options) => {
        if (String(url).includes("/api/app/masuda_run/rankings.json")) {
          return Promise.resolve(
            new Response(
              state === "error" ? JSON.stringify({ error: { message: "ランキングの取得に失敗しました。" } }) : "[]",
              {
                status: state === "error" ? 500 : 200,
                headers: { "Content-Type": "application/json" },
              },
            ),
          )
        }
        return originalFetch(url, options)
      }
    }, state)
    await openPage(page, "/others")
    await page.getByRole("button", { name: "増田RUN 2を開く" }).click()
    await expect(page.getByTestId("app-content")).toHaveAttribute("aria-hidden", "false")
    await page.getByRole("button", { name: "ランキング", exact: true }).click()
    await expect(
      page.getByText(state === "error" ? "ランキングの取得に失敗しました。" : "まだランキングがありません。"),
    ).toBeVisible()
    const message = state === "error" ? page.getByRole("alert") : page.getByText("まだランキングがありません。")
    await expect(message).toBeAttached()
    await expect(page.locator(".masuda-run canvas")).toBeVisible()
    await screenshot(page, `rankings-${state}`)
  })
}

for (const state of ["loading", "warning", "error"]) {
  test(`ruby ${state}`, async ({ page }) => {
    if (state === "warning") await page.clock.install()
    await page.addInitScript((state) => {
      window.Worker = class {
        static terminated = 0
        addEventListener(type, listener) {
          if (type === "message") this.listener = listener
        }
        postMessage() {
          if (state === "error") this.listener({ data: { error: "Ruby の実行に失敗しました。" } })
        }
        terminate() { window.Worker.terminated++ }
      }
    }, state)
    await mockPageProps(page, "/articles/visual-article-1", (props) => {
      props.article.content = props.article.content.replace(
        "ゆっくり過ごした週末の記録です。",
        '</p><pre><code class="language-ruby">puts :hello</code></pre><p>',
      )
    })
    await openPage(page, "/articles/visual-article-1")
    const run = page.getByRole("button", { name: "▶ 実行" })
    await expect(run).toHaveCSS("font-size", "12px")
    await expect(run).toHaveCSS("height", "44px")
    await run.click()
    if (state === "warning") await page.clock.fastForward(3000)
    const runner = page.getByTestId("ruby-code-runner")
    await runner.scrollIntoViewIfNeeded()
    if (state === "loading") await expect(runner.getByRole("status")).toBeVisible()
    else await expect(runner.getByRole("alert")).toContainText(state === "warning" ? "注意" : "失敗")
    const message = state === "loading" ? runner.getByText("実行中...") : runner.getByRole("alert")
    await expect(message).toHaveCSS("font-size", "14px")
    await expect(message).toHaveCSS("line-height", "21px")
    await expect(message).toHaveCSS("color", state === "loading" ? "rgb(102, 102, 102)" : "rgb(0, 0, 0)")
    await expect(runner).toHaveScreenshot(`ruby-${state}.png`)
    if (state === "loading") {
      await runner.getByRole("button", { name: "■ 停止" }).click()
      await expect.poll(() => page.evaluate(() => window.Worker.terminated)).toBe(1)
      await runner.getByRole("button", { name: "▶ 実行" }).click()
      await page.getByRole("link", { name: "ホーム", exact: true }).click()
      await expect(page).toHaveURL("/")
      await expect.poll(() => page.evaluate(() => window.Worker.terminated)).toBe(2)
    }
  })
}

for (const width of [390, 600, 1280, 1920, 2560]) {
  test(`navigation alignment at ${width}px`, async ({ page }, testInfo) => {
    test.skip(testInfo.project.name !== "desktop")
    await page.setViewportSize({ width, height: 844 })
    await openPage(page, "/")
    await openPage(page, "/articles/visual-article-1")
    const bounds = await page.evaluate(() => {
      const main = document.querySelector("main")
      const content = main.firstElementChild
      const rect = (element) => {
        const { x, width } = element.getBoundingClientRect()
        return { x, width }
      }
      return {
        main: rect(main),
        contentLeft: content.getBoundingClientRect().x + parseFloat(getComputedStyle(content).paddingLeft),
        toolbar: rect(document.querySelector("header .MuiToolbar-root")),
        backButton: rect(document.querySelector('button[aria-label="前のページに戻る"]')),
        nav: rect(document.querySelector('nav[aria-label="メインナビゲーション"]')),
        scrollWidth: document.documentElement.scrollWidth,
      }
    })
    const outerWidth = Math.min(width, 1200)
    const padding = width < 600 ? 16 : 24
    const left = (width - outerWidth) / 2 + padding
    expect(bounds.main.width).toBe(outerWidth)
    expect(bounds.toolbar).toEqual(bounds.main)
    expect(bounds.contentLeft).toBe(left)
    expect(bounds.backButton.x).toBeCloseTo(left, 0)
    expect(bounds.nav.x).toBe(left)
    expect(bounds.nav.width).toBe(outerWidth - padding * 2)
    expect(bounds.scrollWidth).toBe(width)
    const links = page.getByRole("navigation", { name: "メインナビゲーション" }).getByRole("link")
    await expect(links).toHaveText(["ホーム", "検索", "記事", "著者", "数字", "その他！"])
    for (const link of await links.all()) {
      await expect(link).toBeVisible()
      const box = await link.boundingBox()
      expect(box.width).toBeGreaterThanOrEqual(44)
      expect(box.height).toBeGreaterThanOrEqual(44)
    }
    await screenshot(page, `navigation-alignment-${width}`)
    await page
      .getByRole("navigation", { name: "メインナビゲーション" })
      .getByRole("link", { name: "著者", exact: true })
      .click()
    await expect(page).toHaveURL(/\/authors$/)
    await page.goBack()
    await expect(page).toHaveURL(/\/articles\/visual-article-1$/)
    await page.getByRole("button", { name: "前のページに戻る" }).click()
    await expect(page).toHaveURL(/\/$/)
  })
}

test.describe("admin feedback states", () => {
  test.use({ serviceWorkers: "block" })

for (const state of ["session", "login", "articles", "media", "upload"]) {
  test(`admin feedback ${state}`, async ({ page }) => {
    const error = { error: { message: "テスト用の通信失敗" } }
    if (state === "session") {
      await page.route("**/api/app/management/session", (route) => route.fulfill({ status: 500, json: error }))
      await openAdmin(page)
    } else if (state === "login") {
      await page.route("**/api/app/management/session", (route) =>
        route.request().method() === "POST" ? route.fulfill({ status: 500, json: error }) : route.continue(),
      )
      await openAdmin(page)
      await page.getByRole("textbox", { name: "ユーザー名" }).fill("visual-owner")
      await page.getByLabel("パスワード").fill("visual-password")
      await page.getByRole("button", { name: "ログイン", exact: true }).click()
    } else {
      await loginAdmin(page)
      if (state === "articles" || state === "media") {
        await page.route(`**/api/app/management/${state}?*`, (route) => route.fulfill({ status: 500, json: error }))
        await page.getByRole("button", { name: state === "articles" ? "記事一覧へ" : "メディア一覧へ" }).click()
      } else {
        await page.getByRole("button", { name: "メディア一覧へ" }).click()
        await page.locator('input[type="file"]').setInputFiles({ name: "invalid.txt", mimeType: "text/plain", buffer: Buffer.from("test") })
      }
    }
    const alert = page.getByRole("alert")
    await expect(alert).toContainText("失敗")
    await expect(alert).toHaveCSS("font-size", "14px")
    await expect(alert).toHaveCSS("line-height", "21px")
    if (["session", "articles", "media"].includes(state)) {
      await expect(page.getByRole("button", { name: "再試行", exact: true })).toBeVisible()
    }
    await screenshot(page, `admin-feedback-${state}`)
  })
}

test("admin feedback empty", async ({ page }) => {
  await loginAdmin(page)
  await page.route("**/api/app/management/articles?*", (route) => route.fulfill({ json: { articles: [], page: 1, has_more: false, total_count: 0 } }))
  await page.getByRole("button", { name: "記事一覧へ" }).click()
  const empty = page.getByText("記事が見つかりませんでした。")
  await expect(empty).toHaveCSS("font-size", "14px")
  await expect(empty).toHaveCSS("color", "rgb(102, 102, 102)")
  await screenshot(page, "admin-feedback-empty")
})

test("admin feedback loading", async ({ page }) => {
  await loginAdmin(page)
  let release
  const ready = new Promise((resolve) => { release = resolve })
  await page.route("**/api/app/management/articles?*", async (route) => {
    await ready
    await route.fulfill({ json: { articles: [], page: 1, has_more: false, total_count: 0 } })
  })
  await page.getByRole("button", { name: "記事一覧へ" }).click()
  await expect(page.getByRole("status").filter({ hasText: "読み込み中" })).toBeVisible()
  try {
    await screenshot(page, "admin-feedback-loading")
  } finally {
    release()
  }
  await expect(page.getByText("記事が見つかりませんでした。")).toBeVisible()
})

})

test("public empty status", async ({ page }) => {
  await openPage(page, "/search?q=unmatched-visual-query")
  const empty = page.getByText("該当する記事はありません。")
  await expect(empty).toHaveCSS("font-size", "14px")
  await expect(empty).toHaveCSS("line-height", "21px")
  await expect(empty).toHaveCSS("color", "rgb(102, 102, 102)")
  await screenshot(page, "public-empty-status")
})

for (const target of ["title", "author", "sentence"]) {
  test(`article focus ${target}`, async ({ page }) => {
    await openPage(page, "/")
    await expect(page.getByRole("heading", { name: "思い込み" })).toBeVisible()
    if (target === "sentence") {
      await scrollToHomeBeginnings(page)
    }
    const link = target === "title"
      ? page.getByRole("heading", { name: "週末の散歩で見つけたもの" }).getByRole("link")
      : target === "author"
        ? page.getByRole("region", { name: "新着" }).getByTestId("article-meta-author").first()
        : page.locator(".sentence-card").first()
    await page.keyboard.press("Tab")
    await link.focus()
    await expect(link).toHaveCSS("outline-color", "rgb(0, 0, 0)")
    await expect(link).toHaveCSS("outline-style", "solid")
    await expect(link).toHaveCSS("outline-width", "2px")
    await expect(link).toHaveCSS("outline-offset", "2px")
    await screenshot(page, `article-focus-${target}`)
    await page.keyboard.press("Tab")
    await expect(link).not.toBeFocused()
  })
}

for (const width of [390, 600, 1280]) {
  test(`sticky alignment ${width}px /search`, async ({ page }, testInfo) => {
    test.skip(testInfo.project.name !== "desktop")
    await page.setViewportSize({ width, height: 844 })
    await openPage(page, "/search")
    await page.addStyleTag({ content: "main { min-height: 200vh; }" })
    const fixed = page.getByRole("textbox", { name: "記事を検索" })
    const bounds = async () => fixed.evaluate((element) => {
      let parent = element
      while (parent && getComputedStyle(parent).position !== "sticky") parent = parent.parentElement
      return {
        top: parent.getBoundingClientRect().top,
        headerBottom: document.querySelector("header").getBoundingClientRect().bottom,
        headerHeight: document.querySelector("header").getBoundingClientRect().height,
      }
    })
    for (const scrollY of [0, 80]) {
      await page.evaluate((y) => window.scrollTo(0, y), scrollY)
      await expect.poll(async () => {
        const value = await bounds()
        return Math.round(value.top - value.headerBottom)
      }).toBe(0)
      expect(Math.round((await bounds()).headerHeight)).toBe(width < 600 ? 45 : 55)
    }
    await screenshot(page, `sticky-search-${width}`)
  })
}

test("masuda tataki play and replay", async ({ page }) => {
  await openPage(page, "/others")
  await page.getByRole("button", { name: "増田たたきを開く" }).click()
  await expect(page.getByTestId("app-content")).toHaveAttribute("aria-hidden", "false")
  await expect(page.getByRole("button", { name: "スタート", exact: true })).toBeEnabled()
  await page.evaluate(() => { Math.random = () => 0 })
  await page.clock.install()
  await page.clock.pauseAt(await page.evaluate(() => Date.now() + 1000))
  await page.getByRole("button", { name: "スタート", exact: true }).click()
  await page.clock.runFor(1000)
  await expect(page.getByRole("status")).toHaveText("2")
  await expect.soft(page).toHaveScreenshot("masuda-tataki-countdown.png")
  await page.clock.runFor(2300)
  await expect(page.getByRole("button", { name: "穴1 増田", exact: true })).toBeVisible()
  const grid = page.getByRole("button", { name: "穴9", exact: true })
  await expect(grid).toBeInViewport()
  await expect.soft(page).toHaveScreenshot("masuda-tataki-playing.png", { maxDiffPixelRatio: 0 })
  await page.getByRole("button", { name: "穴1 増田", exact: true }).click()
  await expect(page.getByText("150点", { exact: true })).toBeVisible()
  await page.clock.fastForward(30000)
  await expect(page.getByRole("status")).toHaveText("TIME UP!")
  await page.clock.runFor(1000)
  await expect(page.getByText("増田ヒット数：1")).toBeVisible()
  await expect(page.getByText("最大コンボ：1")).toBeVisible()
  await expect.soft(page).toHaveScreenshot("masuda-tataki-result.png")
  await page.getByRole("button", { name: "もう一度遊ぶ" }).click()
  await expect(page.getByText("0点", { exact: true })).toBeVisible()
  await page.getByRole("button", { name: "閉じる", exact: true }).click()
  await page.clock.runFor(1000)
  await expect(page.getByRole("dialog")).not.toBeVisible()
})

for (const image of [1, 2]) {
  test(`masuda tataki other character ${image}`, async ({ page }) => {
    await openPage(page, "/others")
    await page.getByRole("button", { name: "増田たたきを開く" }).click()
    await expect(page.getByRole("button", { name: "スタート", exact: true })).toBeEnabled()
    await page.evaluate((image) => {
      let calls = 0
      Math.random = () => ++calls % 3 === 0 ? (image - 1) / 2 : 0.99
    }, image)
    await page.clock.install()
    await page.getByRole("button", { name: "スタート", exact: true }).click()
    await page.clock.runFor(3300)
    await expect(page.getByRole("button", { name: "穴9 その他", exact: true })).toBeVisible()
    await expect(page).toHaveScreenshot(image === 2 ? "masuda-tataki-other-character.png" : "masuda-tataki-other-character-1.png", { maxDiffPixelRatio: 0 })
  })
}

test("ads app fills the available screen", async ({ page }) => {
  await page.route("https://ads.masusono.com/**", (route) =>
    route.fulfill({
      contentType: "text/html; charset=utf-8",
      body: '<!doctype html><html lang="ja"><body style="margin:0;background:#f4f4f4">広告</body></html>',
    }),
  )
  await openPage(page, "/others")
  await page.getByRole("button", { name: "広告を開く" }).click()
  const dialog = page.getByRole("dialog", { name: "広告" })
  await expect(dialog).toBeVisible()
  const frame = dialog.locator("iframe")
  const userId = (await page.context().cookies()).find((cookie) => cookie.name === "user_id").value
  await expect(frame).toHaveAttribute("src", `https://ads.masusono.com/users/${encodeURIComponent(userId)}/ads`)
  await expect(page.frameLocator('iframe[title="広告"]').getByText("広告", { exact: true })).toBeVisible()
  await expect(dialog.getByTestId("app-content")).toHaveCSS("opacity", "1")
  const bounds = await frame.boundingBox()
  const viewport = page.viewportSize()
  expect(bounds.x).toBe(0)
  expect(bounds.width).toBe(viewport.width)
  expect(Math.abs(bounds.y + bounds.height - viewport.height)).toBeLessThan(1)
  await screenshot(page, "ads-app")
  await dialog.getByRole("button", { name: /閉じる/ }).click()
  await expect(dialog).not.toBeVisible()
})

test("numbers distribution", async ({ page }) => {
  await openPage(page, "/numbers")
  const chart = page.getByTestId("numbers-distribution")
  await chart.scrollIntoViewIfNeeded()
  await expect(chart.getByRole("img", { name: "0〜199字：2本", exact: true })).toBeVisible()
  const region = chart.getByRole("region")
  const axis = chart.getByTestId("distribution-axis")
  const axisBefore = await axis.boundingBox()
  expect(axisBefore.width).toBeLessThan(24)
  const chartBounds = await chart.boundingBox()
  const regionBounds = await region.boundingBox()
  expect(regionBounds.x + regionBounds.width).toBeCloseTo(chartBounds.x + chartBounds.width)
  const visibleBuckets = await region.locator('g[role="img"]').evaluateAll((buckets) => {
    const region = buckets[0].closest('[role="region"]').getBoundingClientRect()
    return buckets
      .filter((bucket) =>
        [...bucket.querySelectorAll("text")].every((label) => {
          const bounds = label.getBoundingClientRect()
          return bounds.width > 0 && bounds.left >= region.left && bounds.right <= region.right
        }),
      )
      .map((bucket) => bucket.getAttribute("aria-label"))
  })
  expect(visibleBuckets.length).toBeGreaterThanOrEqual(page.viewportSize().width === 390 ? 9 : 11)
  expect(visibleBuckets).toEqual(expect.arrayContaining([expect.stringMatching(/：0本$/)]))
  const labelsOverlap = await chart.locator('g[role="img"]').evaluateAll((buckets) => {
    const labels = buckets.map((bucket) => bucket.querySelector("text:last-child").getBoundingClientRect())
    return labels.some((label, index) => index > 0 && labels[index - 1].right > label.left)
  })
  expect(labelsOverlap).toBe(false)
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true)
  await page.addStyleTag({ content: "header, nav { visibility: hidden !important; }" })
  await expect(chart).toHaveScreenshot("numbers-distribution.png")
  await region.focus()
  await page.keyboard.press("ArrowRight")
  const scrollable = await region.evaluate((element) => element.scrollWidth > element.clientWidth)
  if (page.viewportSize().width === 390) expect(scrollable).toBe(true)
  if (scrollable) {
    await expect.poll(() => region.evaluate((element) => element.scrollLeft)).toBeGreaterThan(0)
    await region.evaluate((element) => {
      element.scrollLeft = element.scrollWidth
    })
    expect(await axis.boundingBox()).toEqual(axisBefore)
    await expect(chart).toHaveScreenshot("numbers-distribution-end.png")
  }
})
