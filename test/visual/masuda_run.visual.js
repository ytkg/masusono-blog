import { expect, test } from "@playwright/test"
import { openPage } from "./helpers"

test.use({ reducedMotion: "no-preference" })

async function startRun(page, random) {
  await page.route("**/api/app/masuda_run/rankings.json", (route) => route.fulfill({ json: [] }))
  await openPage(page, "/others")
  await page.getByRole("button", { name: "増田RUN 2を開く" }).click()
  await expect(page.getByRole("button", { name: "スタート", exact: true })).toBeVisible()
  // Keep the animation frame at each jump independent of the delay between Playwright calls.
  await page.clock.install({ time: new Date("2026-12-01T00:00:00Z") })
  await page.clock.pauseAt(new Date("2026-12-01T00:00:01.500Z"))
  await page.evaluate((value) => {
    Math.random = () => value
  }, random)
  const canvas = page.getByRole("img", { name: "増田RUN 2のゲーム画面" })
  await canvas.click()
  await expect(page.getByRole("button", { name: "ジャンプ", exact: true })).toBeVisible()
  return canvas
}

test("RUN starts from the opening in one tap and shows the result before retrying", async ({ page }) => {
  const canvas = await startRun(page, 0.5)
  await page.clock.runFor(1248)
  await expect(canvas).toHaveScreenshot("running.png")
  await expect(page.locator(".masuda-run canvas")).toHaveScreenshot("screen-playing.png")
  await page.clock.runFor(2000)
  await expect(page.getByRole("status").filter({ hasText: "GAME OVER" })).toContainText("自己ベスト更新")
  await expect(canvas).toHaveScreenshot("result.png")
  await page.keyboard.press("Space")
  await expect(page.getByText("GAME OVER")).not.toBeVisible()
  await expect(page.getByRole("button", { name: "ジャンプ", exact: true })).toBeVisible()
  await page.clock.runFor(320)
  await page.keyboard.press("ArrowUp")
  await page.clock.runFor(160)
  await expect(canvas).toHaveScreenshot("jump.png")
  await page.keyboard.press("ArrowUp")
  await page.clock.runFor(128)
  await expect(canvas).toHaveScreenshot("double-jump.png")
})

test("RUN slides the photo from the left and the logo from the right", async ({ page }) => {
  await page.addInitScript(() => {
    const drawImage = CanvasRenderingContext2D.prototype.drawImage
    window.entrance = { photo: [], logo: [] }
    const fill = CanvasRenderingContext2D.prototype.fill
    CanvasRenderingContext2D.prototype.fill = function (path, ...args) {
      if (this.canvas.closest(".masuda-run") && path instanceof Path2D && args[0] === "evenodd") {
        window.entrance.logo.push(this.getTransform().e / devicePixelRatio)
      }
      return fill.apply(this, arguments)
    }
    CanvasRenderingContext2D.prototype.drawImage = function (image, ...args) {
      if (this.canvas.closest(".masuda-run") && image instanceof HTMLCanvasElement) {
        if (image.width === 444) window.entrance.photo.push(args[0])
      }
      return drawImage.call(this, image, ...args)
    }
  })
  await openPage(page, "/others")
  await page.getByRole("button", { name: "増田RUN 2を開く" }).click()
  await expect
    .poll(() =>
      page.evaluate(() => {
        const { photo, logo } = window.entrance
        return photo[0] < 0 && photo.at(-1) > photo[0] && logo[0] > innerWidth * 0.9 && logo.at(-1) < logo[0]
      }),
    )
    .toBe(true)
  await page.getByRole("button", { name: "スタート", exact: true }).click()
  await expect(page.getByRole("button", { name: "ジャンプ", exact: true })).toBeVisible()
})

test("RUN fills the area below the shared header without resizing the course", async ({ page, isMobile }) => {
  await openPage(page, "/others")
  await page.getByRole("button", { name: "増田RUN 2を開く" }).click()
  await expect(page.getByRole("button", { name: "スタート", exact: true })).toBeVisible()
  const canvas = page.getByRole("img", { name: "増田RUN 2のゲーム画面" })
  const display = page.locator(".masuda-run canvas")
  await expect(display).toHaveCount(1)
  await page.getByRole("button", { name: "スタート", exact: true }).click()
  const layouts = isMobile
    ? [
        [390, 844, 357, 119],
        [852, 393, 810, 270],
        [844, 260, 573, 191],
      ]
    : [
        [1280, 800, 1248, 416],
        [1366, 768, 1254, 418],
      ]
  for (const [width, height, courseWidth, courseHeight] of layouts) {
    await page.setViewportSize({ width, height })
    const headerHeight = height <= 700 ? 53 : 69
    // The shared dialog animates its width and height when the viewport changes.
    await expect
      .poll(() => display.boundingBox())
      .toEqual({
        x: 0,
        y: headerHeight,
        width,
        height: height - headerHeight,
      })
    await expect.poll(() => canvas.boundingBox()).toMatchObject({ width: courseWidth, height: courseHeight })
    await expect(page.getByRole("button", { name: "閉じる", exact: true })).toBeInViewport({ ratio: 1 })
    await expect(page.getByRole("button", { name: /ジャンプ|リスタート/ })).toBeInViewport({ ratio: 1 })
  }
})

test("RUN keeps the course and controls in view when the phone rotates", async ({ page, isMobile }) => {
  test.skip(!isMobile, "Phone rotation")
  await page.emulateMedia({ reducedMotion: "reduce" })
  await openPage(page, "/others")
  await page.getByRole("button", { name: "増田RUN 2を開く" }).click()
  await expect(page.getByRole("button", { name: "スタート", exact: true })).toBeVisible()
  const canvas = page.getByRole("img", { name: "増田RUN 2のゲーム画面" })
  const start = page.getByRole("button", { name: "スタート", exact: true })
  const jump = page.getByRole("button", { name: "ジャンプ", exact: true })

  await page.setViewportSize({ width: 852, height: 393 })
  await expect.poll(async () => (await canvas.boundingBox()).width).toBeGreaterThan(780)
  await expect(start).toBeInViewport({ ratio: 1 })
  await expect(page).toHaveScreenshot("run-landscape.png")
  await page.getByRole("button", { name: "ランキング", exact: true }).tap()
  await expect(page.getByRole("heading", { name: "ランキング" })).toBeInViewport()
  await page.getByRole("button", { name: "タイトルに戻る" }).tap()
  await expect(canvas).toBeInViewport({ ratio: 1 })
  await expect(page.getByRole("button", { name: "閉じる", exact: true })).toBeInViewport({ ratio: 1 })

  await page.clock.install({ time: new Date("2026-12-01T00:00:00Z") })
  await page.clock.pauseAt(new Date("2026-12-01T00:00:01.500Z"))
  await start.tap()
  await expect(jump).toBeVisible()
  await page.getByRole("button", { name: "ランキング", exact: true }).tap()
  await expect(page.getByRole("heading", { name: "ランキング" })).toBeInViewport()
  await page.getByRole("button", { name: "ゲームに戻る" }).tap()
  await expect(jump).toBeVisible()
  await page.clock.runFor(320)
  await page.setViewportSize({ width: 844, height: 260 })
  await expect.poll(async () => (await canvas.boundingBox()).height).toBeGreaterThan(180)
  await expect(jump).toBeInViewport({ ratio: 1 })
  const course = await canvas.boundingBox()
  expect((await jump.boundingBox()).x).toBeGreaterThanOrEqual(course.x + course.width)
  await jump.tap()
  await page.clock.runFor(160)
  await page.setViewportSize({ width: 390, height: 844 })
  await expect.poll(async () => (await canvas.boundingBox()).width).toBeLessThan(390)
  await expect(jump).toBeInViewport({ ratio: 1 })
  await expect(page.getByRole("heading", { name: "ランキング" })).toBeInViewport()
})

// The first tall obstacle reaches the raised knee around step 153. The old
// rectangle caught the gap even when the lifted shoe cleared the head.
for (const [jumpAt, hits] of [
  [2480, false],
  [2496, true],
]) {
  test(`RUN jumping at ${jumpAt}ms ${hits ? "hits the shoe" : "clears the gap under the knee"}`, async ({ page }) => {
    await startRun(page, 0.1)
    await page.clock.runFor(jumpAt)
    await page.keyboard.press("ArrowUp")
    await page.clock.runFor(400)
    if (hits) await expect(page.getByText("GAME OVER")).toBeVisible()
    else await expect(page.getByRole("button", { name: "ジャンプ", exact: true })).toBeVisible()
  })
}
