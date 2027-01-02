import { expect, it, vi } from "vitest"
import { lightOpening } from "./openingLight"

it("肌の明るさを整えても目、口、髪や透明度を変えない", () => {
  const data = new Uint8ClampedArray(112 * 148 * 4).fill(160)
  const ctx = {
    getImageData: () => ({ width: 112, height: 148, data }),
    putImageData: vi.fn(),
  }
  lightOpening(ctx)
  const pixel = (x, y) => {
    const i = ((y - 16) * 112 + x - 970) * 4
    return [...data.slice(i, i + 4)]
  }
  expect(pixel(1006, 93)[0]).toBeGreaterThan(160)
  expect(pixel(1006, 93)[3]).toBe(160)
  for (const [x, y] of [
    [1016, 74],
    [1058, 80],
    [1025, 120],
    [990, 60],
  ]) {
    expect(pixel(x, y)).toEqual([160, 160, 160, 160])
  }
})

it("補正用の読み取りを禁止された場合も元の表示を維持する", () => {
  const ctx = {
    getImageData() {
      throw new DOMException("Blocked", "SecurityError")
    },
    putImageData: vi.fn(),
  }
  lightOpening(ctx)
  expect(ctx.putImageData).not.toHaveBeenCalled()
})

it("画像読み取りの予期しないエラーを隠さない", () => {
  const error = new Error("invalid canvas")
  expect(() =>
    lightOpening({
      getImageData: () => {
        throw error
      },
    }),
  ).toThrow(error)
})
