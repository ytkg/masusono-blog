import { expect, test } from "@playwright/test"
import { openPage } from "./helpers"

test.use({ reducedMotion: "no-preference" })

test("RUN starts from the opening in one tap and shows the result before retrying", async ({ page }) => {
  await page.route("**/api/app/masuda_run/rankings.json", (route) => route.fulfill({ json: [] }))
  await openPage(page, "/others")
  await page.getByRole("button", { name: "増田RUN 2を開く" }).click()
  await expect(page.getByAltText("増田RUN 2")).toBeVisible()
  // Keep the animation frame at each jump independent of the delay between Playwright calls.
  await page.clock.install({ time: new Date("2026-12-01T00:00:00Z") })
  await page.clock.pauseAt(new Date("2026-12-01T00:00:01.500Z"))
  await page.evaluate(() => {
    Math.random = () => 0.5
  })
  const canvas = page.getByRole("img", { name: "増田RUN 2のゲーム画面" })
  await canvas.click()
  await expect(page.getByRole("button", { name: "ジャンプ", exact: true })).toBeVisible()
  await page.clock.runFor(1248)
  await expect(canvas).toHaveScreenshot("running.png")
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
