import { expect, test } from "@playwright/test"
import { expectNoPageOverflow, mockPageProps, openPage } from "./helpers"

test.use({ serviceWorkers: "block" })

test("Ruby keeps bounded UTF-8 output and clears the notice on a new run", async ({ page }) => {
  await mockPageProps(page, "/articles/visual-article-1", (props) => {
    props.article.content = '<pre><code class="language-ruby">puts "あ" * 30_000</code></pre>'
  })
  await openPage(page, "/articles/visual-article-1")
  const runner = page.getByTestId("ruby-code-runner")
  await runner.getByRole("button", { name: "▶ 実行" }).click()
  const output = runner.getByRole("region", { name: "Ruby実行結果" })
  await expect(output).toBeVisible({ timeout: 20000 })
  const text = await output.textContent()
  expect(text).toBe("あ".repeat(21845))
  expect(new TextEncoder().encode(text).byteLength).toBe(65535)
  const notice = runner.getByRole("alert")
  await expect(notice).toContainText("出力が64KiBを超えたため、続きは省略しました。")
  await notice.scrollIntoViewIfNeeded()
  await expect(notice).toHaveScreenshot("ruby-output-truncated.png")
  await expectNoPageOverflow(page)

  // Hold the next Worker response to observe the reset before it completes.
  await page.evaluate(() => {
    window.Worker = class {
      addEventListener() {}
      postMessage() {}
      terminate() {}
    }
  })
  await runner.getByRole("button", { name: "▶ 実行" }).click()
  await expect(output).toHaveCount(0)
  await expect(notice).toHaveCount(0)
  await runner.getByRole("button", { name: "■ 停止" }).click()
})
