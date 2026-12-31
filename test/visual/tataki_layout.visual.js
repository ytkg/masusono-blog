import { expect, test } from "@playwright/test"
import { openPage } from "./helpers"

test.use({ serviceWorkers: "block" })

test("tataki title and start stay reachable on a short screen with larger text", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 568 })
  await openPage(page, "/others")
  await page.evaluate(() => {
    document.documentElement.style.fontSize = "24px"
  })
  await page.getByRole("button", { name: "増田たたきを開く" }).click()
  await expect(page.getByTestId("app-content")).toHaveAttribute("aria-hidden", "false")

  await expect(page.getByRole("heading", { name: "増田たたき", level: 3 })).toBeInViewport({ ratio: 1 })
  await page.mouse.move(160, 400)
  await page.mouse.wheel(0, 600)
  const start = page.getByRole("button", { name: "スタート", exact: true })
  await expect(start).toBeInViewport({ ratio: 1 })
  await expect(page.getByRole("button", { name: "閉じる", exact: true })).toBeInViewport({ ratio: 1 })
  await start.click()
  await expect(page.getByText("残り 30秒")).toBeVisible()
})
