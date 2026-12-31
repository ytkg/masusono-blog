import { expect, test } from "@playwright/test"
import { openPage } from "./helpers"

test.use({ serviceWorkers: "block", viewport: { width: 320, height: 568 } })

async function openMediaDetail(page, item) {
  await page.route("**/api/app/management/media?*", (route) =>
    route.fulfill({ json: { media: [item], total_count: 1, has_more: false, page: 1 } }),
  )
  await page.route(item.url, (route) => route.fulfill({ path: "public/icons/icon-512.png", contentType: "image/png" }))
  await openPage(page, "/others")
  await page.getByRole("button", { name: "管理を開く" }).click()
  await page.getByRole("textbox", { name: "ユーザー名" }).fill("visual-owner")
  await page.getByLabel("パスワード").fill("visual-password")
  await page.getByRole("button", { name: "ログイン", exact: true }).click()
  await page.getByRole("button", { name: "メディア一覧へ" }).click()
  const filename = new URL(item.url).pathname.split("/").pop()
  const trigger = page.getByRole("button", { name: `${filename}の詳細を表示`, exact: true })
  await trigger.click()
  return { detail: page.getByRole("dialog", { name: `${filename} メディア詳細を閉じる`, exact: true }), trigger }
}

test("media long filename leaves full metadata reachable with enlarged text on a short screen", async ({ page }) => {
  const filename = `${"photo_".repeat(30)}.png`
  const { detail, trigger } = await openMediaDetail(page, {
    id: "long-name",
    url: `https://example.com/${filename}`,
    width: 512,
    height: 512,
    alt: "風景",
    tags: ["写真"],
  })
  await page.evaluate(() => {
    document.documentElement.style.fontSize = "24px"
  })
  await expect(detail.getByText(filename, { exact: true })).toHaveText(filename)
  for (const text of ["画像サイズ: 512 × 512 px", "代替テキスト: 風景", "タグ: 写真"]) {
    const metadata = detail.getByText(text, { exact: true })
    await metadata.scrollIntoViewIfNeeded()
    await expect(metadata).toBeInViewport({ ratio: 1 })
  }
  await detail.getByRole("button", { name: "メディア詳細を閉じる" }).click()
  await expect(detail).not.toBeVisible()
  await expect(trigger).toBeFocused()
  await expect(page.getByRole("dialog", { name: "管理", exact: true })).toBeVisible()
})

test("media long alt and tags wrap inside the detail without losing text", async ({ page }) => {
  const alt = "landscape_".repeat(20)
  const tag = "photograph_".repeat(15)
  const { detail } = await openMediaDetail(page, {
    id: "long-metadata",
    url: "https://example.com/photo.png",
    width: 512,
    height: 512,
    alt,
    tags: [tag],
  })
  for (const fontSize of ["16px", "24px"]) {
    await page.evaluate((value) => {
      document.documentElement.style.fontSize = value
    }, fontSize)
    const content = detail.locator(".MuiDialogContent-root")
    expect(await content.evaluate((element) => element.scrollWidth - element.clientWidth)).toBeLessThanOrEqual(1)
    await expect(detail.getByText(`代替テキスト: ${alt}`, { exact: true })).toHaveText(`代替テキスト: ${alt}`)
    const tags = detail.getByText(`タグ: ${tag}`, { exact: true })
    await tags.scrollIntoViewIfNeeded()
    await expect(tags).toBeInViewport({ ratio: 1 })
  }
})
