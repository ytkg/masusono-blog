import { fireEvent, render, screen, waitFor } from "@testing-library/react"
import { expect, it, vi } from "vitest"
import GreedApp from "./GreedApp"

vi.mock("@inertiajs/react", async () => {
  const { MockInertiaLinkWithoutPrefetch } = await import("@/test/inertiaLinkMocks")
  return { Link: MockInertiaLinkWithoutPrefetch }
})

it("強欲アプリを閉じると途中の買い物をリセットし、次回また最初から遊べる", async () => {
  render(<GreedApp />)
  fireEvent.click(screen.getByRole("button", { name: "強欲を開く" }))
  fireEvent.click(await screen.findByRole("button", { name: "買い物を始める" }, { timeout: 2500 }))
  fireEvent.click(screen.getByRole("button", { name: "塩むすびを追加" }))
  expect(screen.getByText("あなたのカゴ：100円 / 10,000円")).toBeInTheDocument()
  fireEvent.click(screen.getByRole("button", { name: "閉じる" }))
  await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument())
  fireEvent.click(screen.getByRole("button", { name: "強欲を開く" }))
  fireEvent.click(await screen.findByRole("button", { name: "買い物を始める" }, { timeout: 2500 }))
  expect(screen.getByText("あなたのカゴ：0円 / 10,000円")).toBeInTheDocument()
})
