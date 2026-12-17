import { describe, expect, it, vi } from "vitest"
import { drawCloud } from "./draw"

describe("drawCloud", () => {
  it("立体感のある雲を描画する", () => {
    const bodyGradient = { addColorStop: vi.fn() }
    const highlightGradient = { addColorStop: vi.fn() }
    const ctx = {
      beginPath: vi.fn(),
      moveTo: vi.fn(),
      bezierCurveTo: vi.fn(),
      closePath: vi.fn(),
      ellipse: vi.fn(),
      fill: vi.fn(),
      fillStyle: "",
      createLinearGradient: vi.fn(() => bodyGradient),
      createRadialGradient: vi.fn(() => highlightGradient),
    }

    drawCloud(ctx, 10, 20, 100, 40, { leftPuffX: 0.3, leftPuffY: 0.5, centerPuffY: 0.15, rightPuffY: 0.2 })

    expect(ctx.bezierCurveTo).toHaveBeenCalledTimes(6)
    expect(ctx.bezierCurveTo).toHaveBeenNthCalledWith(1, 17, 42, 30, 36.8, 40, 40)
    expect(ctx.bezierCurveTo).toHaveBeenNthCalledWith(2, 44, 28.8, 58, 26, 70, 30.8)
    expect(ctx.createLinearGradient).toHaveBeenCalledWith(10, 20, 10, 60)
    expect(bodyGradient.addColorStop).toHaveBeenCalledTimes(3)
    expect(ctx.createRadialGradient).toHaveBeenCalledTimes(1)
    expect(highlightGradient.addColorStop).toHaveBeenCalledTimes(2)
    expect(ctx.fill).toHaveBeenCalledTimes(2)
  })
})
