import { expect, test } from "@playwright/test"
import { openPage } from "./helpers"

test("holding Space on the RUN canvas does not hand repeats to native scrolling", async ({ page }) => {
  await openPage(page, "/others")
  await page.getByRole("button", { name: "増田RUN 2を開く" }).click()
  await expect(page.getByTestId("app-content")).toHaveAttribute("aria-hidden", "false")
  await page.getByRole("img", { name: "増田RUN 2のゲーム画面" }).focus()
  await page.evaluate(() => {
    window.repeatedKey = null
    window.addEventListener("keydown", (event) => {
      if (event.repeat && event.key === " ") window.repeatedKey = event
    })
  })
  await page.keyboard.down("Space")
  await page.keyboard.down("Space")
  await page.keyboard.up("Space")
  expect(await page.evaluate(() => window.repeatedKey?.defaultPrevented)).toBe(true)
})

test("holding Enter on the RUN action button activates only once", async ({ page }) => {
  await openPage(page, "/others")
  await page.getByRole("button", { name: "増田RUN 2を開く" }).click()
  const action = page.getByRole("button", { name: "スタート", exact: true })
  await action.focus()
  await action.evaluate((button) => {
    window.runActionClicks = 0
    button.addEventListener("click", () => window.runActionClicks++)
  })
  await page.keyboard.down("Enter")
  await expect(page.getByRole("button", { name: "ジャンプ", exact: true })).toBeFocused()
  await page.keyboard.down("Enter")
  await page.keyboard.up("Enter")
  expect(await page.evaluate(() => window.runActionClicks)).toBe(1)
  await page.keyboard.press("Enter")
  expect(await page.evaluate(() => window.runActionClicks)).toBe(2)
  await page.keyboard.press("Space")
  expect(await page.evaluate(() => window.runActionClicks)).toBe(3)
})
