import { expect, test } from "@playwright/test"
import { openPage } from "./helpers"

test.use({ serviceWorkers: "block" })

test("RUN ranking scroll stays synchronized after rotation", async ({ page }) => {
  await page.addInitScript(() => {
    const fill = CanvasRenderingContext2D.prototype.fillText
    CanvasRenderingContext2D.prototype.fillText = function (label, x, y) {
      if (label === "User 3") window.lastRankY = this.getTransform().f / devicePixelRatio + y
      return fill.apply(this, arguments)
    }
  })
  await page.route("**/api/app/masuda_run/rankings.json", (route) =>
    route.fulfill({
      json: Array.from({ length: 10 }, (_, i) => ({
        rank: i + 1,
        userId: `u${i}`,
        name: `User ${i}`,
        score: 1000 - i,
        rankedAt: "2026/12/20",
      })),
    }),
  )
  await page.setViewportSize({ width: 390, height: 568 })
  await openPage(page, "/others")
  await page.getByRole("button", { name: "増田RUN 2を開く" }).click()
  await page.getByRole("button", { name: "ランキング", exact: true }).click()
  const scroll = page.getByRole("region", { name: "増田RUN 2ランキング（スクロールできます）" })
  await expect.poll(() => scroll.evaluate((node) => node.clientHeight)).toBeLessThan(400)
  await expect(page.getByTestId("app-content")).toHaveAttribute("aria-hidden", "false")
  await scroll.focus()
  await scroll.evaluate((node) => {
    node.scrollTop = 50
  })
  await expect.poll(() => scroll.evaluate((node) => node.scrollTop)).toBeGreaterThan(40)
  await page.setViewportSize({ width: 852, height: 393 })
  await expect.poll(() => scroll.evaluate((node) => node.clientWidth)).toBe(820)
  await expect(scroll).toBeFocused()
  await expect.poll(() => scroll.evaluate((node) => node.scrollTop)).toBe(0)
  await expect
    .poll(async () => {
      const canvasY = await page.evaluate(
        () => document.querySelector(".masuda-run canvas").getBoundingClientRect().top + window.lastRankY,
      )
      const row = await page.getByRole("row").filter({ hasText: "User 3" }).boundingBox()
      return Math.abs(canvasY - row.y - row.height / 2)
    })
    .toBeLessThan(2)
  await page.keyboard.press("ArrowDown")
  await expect.poll(() => scroll.evaluate((node) => node.scrollTop)).toBeGreaterThan(0)
})
