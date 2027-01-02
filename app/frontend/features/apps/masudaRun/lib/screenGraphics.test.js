import { afterEach, expect, it, vi } from "vitest"
import { canvasContext, mockPath2D } from "@/test/canvasContext"
import { drawButton, drawScores, gradient } from "./screenGraphics"
import { screenLayout } from "./screenLayout"

afterEach(() => vi.unstubAllGlobals())

it("指定された色を指定位置でグラデーションに反映する", () => {
  const ctx = canvasContext()
  const fill = gradient(ctx, 0, 0, 100, 50, [
    [0, "black"],
    [1, "white"],
  ])
  expect(ctx.createLinearGradient).toHaveBeenCalledWith(0, 0, 100, 50)
  expect(fill.addColorStop.mock.calls).toEqual([
    [0, "black"],
    [1, "white"],
  ])
})

it.each([screenLayout(390, 775), screenLayout(844, 300), screenLayout(1080, 300)])(
  "画面の向きにかかわらずスコアと新しいハイスコアを5桁で表示する",
  (layout) => {
    mockPath2D()
    const ctx = canvasContext()
    drawScores(ctx, layout, 123, 42)
    expect(ctx.fillText.mock.calls.map(([label]) => label)).toContain("スコア")
    expect(ctx.fillText.mock.calls.map(([label]) => label)).toContain("ハイスコア")
    expect(ctx.fillText.mock.calls.filter(([label]) => label === "00123")).toHaveLength(2)
    ctx.fillText.mockClear()
    drawScores(ctx, layout, 9, 42)
    expect(ctx.fillText.mock.calls.map(([label]) => label)).toEqual(["⚑", "スコア", "00009", "ハイスコア", "00042"])
  },
)

it("有効なジャンプボタンは装飾付きで矢印を上向きにし、冷却中のリスタートでは装飾しない", () => {
  mockPath2D()
  const ctx = canvasContext()
  const area = { left: 16, top: 80, width: 300, height: 50 }
  drawButton(ctx, area, "ジャンプ")
  expect(ctx.fillRect).toHaveBeenCalledTimes(6)
  expect(ctx.rotate).toHaveBeenCalledWith(-Math.PI / 2)
  expect(ctx.fillText).toHaveBeenCalledWith("ジャンプ", 136, 25)
  ctx.fillRect.mockClear()
  ctx.rotate.mockClear()
  drawButton(ctx, area, "リスタート", true)
  expect(ctx.fillRect).not.toHaveBeenCalled()
  expect(ctx.rotate).not.toHaveBeenCalled()
  expect(ctx.fillText).toHaveBeenCalledWith("リスタート", 136, 25)
})
