import { act, fireEvent, render, screen } from "@testing-library/react"
import { afterEach, expect, it, vi } from "vitest"
import OpeningQuizApp from "./OpeningQuizApp"

afterEach(() => vi.unstubAllGlobals())

it("ページを離れると読み込み中の出題データ取得を中止する", async () => {
  vi.stubGlobal(
    "fetch",
    vi.fn(
      (_url, { signal }) =>
        new Promise((_resolve, reject) => {
          signal.addEventListener("abort", () => reject(new DOMException("Aborted", "AbortError")), { once: true })
        }),
    ),
  )
  const { unmount } = render(<OpeningQuizApp />)
  fireEvent.click(screen.getByRole("button", { name: "これって誰の書き出し？を開く" }))
  expect(fetch).toHaveBeenCalledOnce()
  const [url, { signal }] = fetch.mock.calls[0]
  expect(url).toBe("/api/app/opening_quiz")
  expect(signal.aborted).toBe(false)

  unmount()

  expect(signal.aborted).toBe(true)
  await act(async () => {})
})
