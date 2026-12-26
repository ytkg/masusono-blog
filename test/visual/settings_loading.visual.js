import { expect, test } from "@playwright/test"
import { openPage } from "./helpers"

test.use({ serviceWorkers: "block" })

test("settings remain usable while notification readiness times out and retries", async ({ page }) => {
  await page.context().addCookies([{ name: "user_id", value: "11111111-1111-4111-8111-111111111111", url: "http://localhost:3000" }])
  await page.clock.install()
  await page.addInitScript(() => {
    let attempts = 0
    const old = Promise.withResolvers()
    window.finishOldNotificationLookup = () =>
      old.resolve({ pushManager: { getSubscription: async () => ({ endpoint: "https://example.invalid/old" }) } })
    Object.defineProperty(navigator, "serviceWorker", {
      value: {
        register: async () => ({}),
        get ready() {
          attempts += 1
          return attempts === 1 ? old.promise : Promise.resolve({ pushManager: { getSubscription: async () => null } })
        },
      },
    })
    Object.defineProperty(window, "Notification", { value: { permission: "default" } })
    window.PushManager = function () {}
  })
  await page.route("**/api/app/web_push/subscription.json?*", (route) => route.fulfill({ json: { subscribed: true } }))
  await openPage(page, "/others")
  await page.getByRole("button", { name: "設定を開く" }).click()
  const dialog = page.getByRole("dialog", { name: "設定" })
  await expect(page.getByTestId("app-content")).toHaveAttribute("aria-hidden", "false")
  await expect(dialog.getByRole("status")).toHaveText("通知設定を確認中...")
  const notifications = dialog.getByRole("switch", { name: "新着記事の通知" })
  await expect(notifications).toBeDisabled()
  await dialog.getByRole("button", { name: "変更", exact: true }).click()
  await expect(dialog.getByRole("textbox", { name: "表示名" })).toBeEditable()
  const logo = dialog.getByRole("switch", { name: "期間限定ロゴ" })
  await logo.check()
  await expect(logo).toBeChecked()
  await page.clock.fastForward(5000)
  await expect(dialog.getByRole("alert")).toContainText("通知設定の取得に時間がかかっています。再試行してください。")
  await expect(notifications).toBeDisabled()
  await expect(dialog.getByText("ユーザーID：11111111-1111-4111-8111-111111111111")).toBeVisible()
  await expect(dialog).toHaveScreenshot("settings-notification-timeout.png")
  await dialog.getByRole("button", { name: "通知設定を再試行" }).click()
  await expect(notifications).toBeEnabled()
  await expect(notifications).not.toBeChecked()
  await expect(dialog.getByRole("alert")).toHaveCount(0)
  const obsoleteResponse = page.waitForResponse((response) => response.url().includes("/web_push/subscription.json?"))
  await page.evaluate(() => window.finishOldNotificationLookup())
  await (await obsoleteResponse).finished()
  await page.evaluate(() => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))))
  await expect(notifications).not.toBeChecked()
  await dialog.getByRole("button", { name: "閉じる", exact: true }).click()
  await expect(dialog).toHaveCount(0)
  await page.getByRole("button", { name: "設定を開く" }).click()
  await expect(page.getByTestId("app-content")).toHaveAttribute("aria-hidden", "false")
  await expect(notifications).toBeEnabled()
  await expect(notifications).not.toBeChecked()
})
