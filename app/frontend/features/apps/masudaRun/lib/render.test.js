import { describe, expect, it, vi } from "vitest"
import { CFG, CHAR_H, CHAR_W } from "./constants"
import { drawCoast, prepareCoast, drawObstacles, drawPlayer, drawRunnerEffects, drawGulls } from "./render"
import { createInitialWorld } from "./world"

describe("走行演出", () => {
  it("遠景の両端を重ねてスクロールの継ぎ目をぼかす", () => {
    const ctx = { drawImage: vi.fn(), createLinearGradient: () => ({ addColorStop() {} }), fillRect: vi.fn() }
    const getContext = vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(ctx)
    try {
      const image = { width: 1000, height: 300 }
      const tile = prepareCoast(image)
      expect(tile.width).toBe(920)
      expect(ctx.drawImage).toHaveBeenLastCalledWith(image, -920, 0)
      getContext.mockReturnValue(null)
      expect(prepareCoast(image)).toBe(image)
    } finally {
      getContext.mockRestore()
    }
  })

  it("島、波、砂浜の順に速く流れ、画面端から次の背景が続く", () => {
    const image = { width: 2172, height: 724 }
    const ctx = { drawImage: vi.fn() }
    drawCoast(ctx, image, 1000)
    expect(ctx.drawImage.mock.calls.map((call) => call[5])).toEqual([-50, 850, -200, 700, -100, 800])
    ctx.drawImage.mockClear()
    drawCoast(ctx, image, 18000)
    expect(ctx.drawImage).toHaveBeenCalledTimes(3)
    expect(ctx.drawImage.mock.calls.every((call) => call[5] === 0)).toBe(true)
  })

  it("砂ぼこりと回転の軌跡はワールドも出現用乱数も変更せず、動きを減らす設定では影だけ描く", () => {
    const world = createInitialWorld()
    const ctx = Object.fromEntries(
      ["save", "beginPath", "ellipse", "fill", "arc", "restore", "translate", "rotate", "stroke"].map((key) => [
        key,
        vi.fn(),
      ]),
    )
    const random = vi.spyOn(Math, "random")
    try {
      const initial = structuredClone(world)
      drawRunnerEffects(ctx, world, 32, false)
      expect(ctx.arc).toHaveBeenCalledTimes(3)
      expect(world).toEqual(initial)
      world.player.onGround = false
      world.player.y -= 80
      world.player.spin = CFG.SPIN_MS / 2
      const jumping = structuredClone(world)
      drawRunnerEffects(ctx, world, 32, false)
      expect(ctx.stroke).toHaveBeenCalledTimes(2)
      ctx.arc.mockClear()
      drawRunnerEffects(ctx, world, 32, true)
      expect(ctx.arc).not.toHaveBeenCalled()
      expect(ctx.ellipse).toHaveBeenCalledTimes(3)
      expect(world).toEqual(jumping)
      expect(random).not.toHaveBeenCalled()
    } finally {
      random.mockRestore()
    }
  })
})

describe("drawObstacles", () => {
  it("画像があれば drawImage、なければ fillRect を使う", () => {
    const ctx = {
      drawImage: vi.fn(),
      fillRect: vi.fn(),
    }
    const tallImage = { width: 40, height: 20 }

    drawObstacles(
      ctx,
      [
        { x: 10, y: 20, w: 30, h: 40, kind: "tall" },
        { x: 50, y: 60, w: 20, h: 30, kind: "short" },
      ],
      { tall: tallImage, short: null },
    )

    expect(ctx.drawImage).toHaveBeenCalledTimes(1)
    expect(ctx.fillRect).toHaveBeenCalledWith(50, 60, 20, 30)
  })
})

describe("drawPlayer", () => {
  it("接地中は4コマを繰り返し、着地でジャンプ画像から切り替える", () => {
    const ctx = { drawImage: vi.fn() }
    const { player } = createInitialWorld()
    const images = { player: {}, jump: {}, tuck: {} }
    for (const time of [0, 100, 200, 300, 400]) drawPlayer(ctx, player, images, time)
    expect(ctx.drawImage.mock.calls.map(([image, left]) => [image, left])).toEqual(
      [0, 262, 466, 751, 0].map((left) => [images.player, left]),
    )
  })

  it("通常ジャンプでは片膝を上げた画像を描く", () => {
    const ctx = {
      drawImage: vi.fn(),
      fillRect: vi.fn(),
    }

    drawPlayer(ctx, { x: 20, y: 100, w: 40, h: 50, spin: 0 }, { jump: { width: 10, height: 10 } }, 0)

    expect(ctx.drawImage).toHaveBeenCalledWith(
      expect.anything(),
      Math.round(20 - (CHAR_W - 40) / 2),
      Math.round(100 + 50 - CHAR_H),
      CHAR_W,
      CHAR_H,
    )
    expect(ctx.fillRect).not.toHaveBeenCalled()
  })

  it("二段ジャンプが画面上端を越えても、回転の描画だけを画面内に収める", () => {
    const ctx = Object.fromEntries(["save", "translate", "rotate", "drawImage", "restore"].map((key) => [key, vi.fn()]))
    const player = Object.freeze({ ...createInitialWorld().player, y: -52, spin: 200, onGround: false })
    drawPlayer(ctx, player, { tuck: { width: 320, height: 306 } }, 0)
    expect(ctx.translate.mock.calls[0][1]).toBeGreaterThanOrEqual(CHAR_H / 2)
  })

  it("画像がなければ矩形で描く", () => {
    const ctx = {
      drawImage: vi.fn(),
      fillRect: vi.fn(),
    }

    drawPlayer(ctx, { x: 20, y: 100, w: 40, h: 50, spin: 0 }, {}, 0)

    expect(ctx.fillRect).toHaveBeenCalledTimes(1)
  })
})

it.each([CFG.SPIN_MS, CFG.SPIN_MS / 2, CFG.SPIN_MS / 4])("回転の残り時間 %i に応じて中心を軸に描画する", (spin) => {
  const ctx = Object.fromEntries(["save", "translate", "rotate", "drawImage", "restore"].map((key) => [key, vi.fn()]))
  const player = { x: 20, y: 100, w: 40, h: 50, spin }
  const image = { width: 10, height: 10 }
  drawPlayer(ctx, player, { tuck: image }, 0)
  expect(ctx.translate).toHaveBeenCalledWith(
    Math.round(player.x - (CHAR_W - player.w) / 2) + CHAR_W / 2,
    Math.round(player.y + player.h - CHAR_H) + CHAR_H / 2,
  )
  expect(ctx.rotate).toHaveBeenCalledWith((1 - spin / CFG.SPIN_MS) * Math.PI * 2)
  const size = Math.round(CHAR_H * 0.68)
  expect(ctx.drawImage).toHaveBeenCalledWith(image, -size / 2, -size / 2, size, size)
  expect(ctx.save).toHaveBeenCalledOnce()
  expect(ctx.restore).toHaveBeenCalledOnce()
  expect(ctx.save.mock.invocationCallOrder[0]).toBeLessThan(ctx.rotate.mock.invocationCallOrder[0])
  expect(ctx.drawImage.mock.invocationCallOrder[0]).toBeLessThan(ctx.restore.mock.invocationCallOrder[0])
})

it("背景画像が未読込の場合は空色でコースを覆う", () => {
  const ctx = { fillRect: vi.fn(), drawImage: vi.fn() }
  drawCoast(ctx, null, 0)
  expect(ctx.fillStyle).toBe("#bfe9f5")
  expect(ctx.fillRect).toHaveBeenCalledWith(0, 0, CFG.BASE_W, CFG.BASE_H)
  expect(ctx.drawImage).not.toHaveBeenCalled()
})

it("3羽の鳥が時間に合わせて左へ移動し、描画後は座標を復元する", () => {
  const ctx = Object.fromEntries(
    ["save", "restore", "translate", "scale", "beginPath", "moveTo", "quadraticCurveTo", "fill"].map((key) => [
      key,
      vi.fn(),
    ]),
  )
  drawGulls(ctx, 0)
  const first = ctx.translate.mock.calls.map(([x]) => x)
  expect(first).toHaveLength(3)
  expect(ctx.fill).toHaveBeenCalledTimes(3)
  ctx.translate.mockClear()
  drawGulls(ctx, 100)
  expect(ctx.translate.mock.calls.map(([x]) => x)).toEqual(first.map((x) => expect.closeTo(x - 5.6)))
  expect(ctx.save.mock.calls.length).toBe(ctx.restore.mock.calls.length)
})
