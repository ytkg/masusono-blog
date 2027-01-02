import { render, screen } from "@testing-library/react"
import { expect, it, vi } from "vitest"
import SentenceFeedCard from "./SentenceFeedCard"

vi.mock("@inertiajs/react", async () => {
  const { MockInertiaLinkWithoutPrefetch } = await import("@/test/inertiaLinkMocks")
  return { Link: MockInertiaLinkWithoutPrefetch }
})

it.each([
  [3, "1.82rem"],
  [10, "1.56rem"],
  [20, "1.34rem"],
  [32, "1.12rem"],
  [50, "0.98rem"],
  [51, "0.88rem"],
])("文字数が%dの書き出しはカード内に収まるよう文字サイズを調整する", (length, fontSize) => {
  const sentence = "文".repeat(length)
  render(<SentenceFeedCard article={{ id: "first" }} hasRevealed sentence={sentence} revealDelay={0} />)
  const actual = getComputedStyle(screen.getByText(sentence)).fontSize
  const rootPx = Number.parseFloat(getComputedStyle(document.documentElement).fontSize) || 16
  const actualPx = Number.parseFloat(actual) * (actual.endsWith("rem") ? rootPx : 1)
  expect(actualPx).toBeCloseTo(Number.parseFloat(fontSize) * rootPx)
  expect(screen.getByRole("link", { name: sentence })).toHaveAttribute("href", "/articles/first")
})
