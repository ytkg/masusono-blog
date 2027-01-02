import { fireEvent, render, screen, waitFor } from "@testing-library/react"
import { expect, it, vi } from "vitest"
import MasudaTatakiApp from "./MasudaTatakiApp"

vi.mock("./assets", () => ({
  IMAGES: ["/masuda.webp", "/other1.webp", "/other2.webp"],
  loadImages: vi.fn().mockResolvedValue([]),
}))

it("増田たたきをアプリから開いてスタート画面を表示し、閉じられる", async () => {
  render(<MasudaTatakiApp />)
  fireEvent.click(screen.getByRole("button", { name: "増田たたきを開く" }))
  expect(await screen.findByRole("button", { name: "スタート" }, { timeout: 2500 })).toBeInTheDocument()
  fireEvent.click(screen.getByRole("button", { name: "閉じる" }))
  await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument())
})
