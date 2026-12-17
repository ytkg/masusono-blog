import { afterEach, expect, it, vi } from "vitest"
import { createCollisionTest } from "./collision"
import { createInitialWorld } from "./world"

afterEach(() => vi.restoreAllMocks())

it("遠くの障害物では画素を取得せず、近くでは回転を反映した重なりだけを調べる", () => {
  const { player } = createInitialWorld()
  player.onGround = false
  player.spin = 125
  const images = { tuck: { width: 320, height: 306 }, tall: { width: 185, height: 528 } }
  const obstacle = { kind: "tall", x: 920, y: 186, w: 20, h: 54 }
  const ctx = {
    canvas: { width: 300, height: 150 },
    clearRect: vi.fn(),
    save: vi.fn(),
    restore: vi.fn(),
    translate: vi.fn(),
    rotate: vi.fn(),
    drawImage: vi.fn(),
    getImageData: vi
      .fn()
      .mockReturnValueOnce({ data: [255, 255, 255, 0, 255, 255, 255, 1] })
      .mockReturnValueOnce({ data: [0, 0, 0, 0, 0, 0, 0, 255] }),
  }
  const getContext = vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(ctx)
  const collides = createCollisionTest()
  expect(collides(player, obstacle, images, 0)).toBe(false)
  expect(getContext).not.toHaveBeenCalled()
  obstacle.x = 80
  expect(collides(player, obstacle, images, 0)).toBe(false)
  expect(ctx.rotate).toHaveBeenCalledWith(1.5 * Math.PI)
  expect(ctx.globalCompositeOperation).toBe("source-in")
  expect(ctx.getImageData).toHaveBeenCalledWith(0, 0, 24, 64)
  expect(collides(player, obstacle, images, 0)).toBe(true)
  expect(getContext).toHaveBeenCalledOnce()
})
