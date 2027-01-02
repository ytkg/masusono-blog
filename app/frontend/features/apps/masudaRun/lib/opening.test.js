import { afterEach, expect, it, vi } from "vitest"
import { canvasContext, mockPath2D } from "@/test/canvasContext"
import { drawOpening, INTRO_MS, introOffset, prepareOpening } from "./opening"
import { screenLayout } from "./screenLayout"

afterEach(() => {
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})

it("開幕アニメーションは指定時間内だけスライドし、開始前と終了後は範囲を超えない", () => {
  expect(introOffset(-10)).toBe(1)
  expect(introOffset(0)).toBe(1)
  expect(introOffset(INTRO_MS / 2)).toBe(0.125)
  expect(introOffset(INTRO_MS)).toBe(0)
  expect(introOffset(INTRO_MS * 2)).toBe(0)
})

it("写真を切り出してぼかした縁を作り、画像のあるタイトル画面を縦横に表示する", () => {
  mockPath2D()
  const fullCtx = canvasContext()
  const photoCtx = canvasContext()
  vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValueOnce(fullCtx).mockReturnValueOnce(photoCtx)
  const image = { naturalWidth: 1254, naturalHeight: 415 }
  const art = prepareOpening(image)
  expect(art.source).toBe(image)
  expect([art.full.width, art.full.height]).toEqual([1254, 415])
  expect(fullCtx.drawImage).toHaveBeenCalledWith(image, 0, 0)
  expect([art.photo.width, art.photo.height]).toEqual([444, 415])
  expect(photoCtx.drawImage).toHaveBeenCalledWith(art.full, 810, 0, 444, 415, 0, 0, 444, 415)
  expect(photoCtx.globalCompositeOperation).toBe("destination-in")

  const portrait = screenLayout(390, 775)
  const ctx = canvasContext()
  drawOpening(ctx, portrait, art, 99, 0.5)
  expect(ctx.drawImage).toHaveBeenCalledWith(art.photo, expect.any(Number), 0, expect.any(Number), expect.any(Number))
  expect(ctx.drawImage.mock.calls.some(([source]) => source === art.full)).toBe(false)
  expect(ctx.fillText.mock.calls.map(([label]) => label)).toContain("00099")
  expect(ctx.fillText.mock.calls.map(([label]) => label)).toContain("スタート")
  ctx.drawImage.mockClear()
  drawOpening(ctx, portrait, art, 99, 0)
  expect(ctx.drawImage.mock.calls.some(([source]) => source === art.full)).toBe(true)
  expect(ctx.fill.mock.calls.some(([, rule]) => rule === "evenodd")).toBe(true)

  const landscape = screenLayout(1000, 300)
  ctx.drawImage.mockClear()
  drawOpening(ctx, landscape, art, 99, 0.5)
  expect(ctx.drawImage.mock.calls.some(([source]) => source === art.photo)).toBe(true)
  expect(ctx.drawImage.mock.calls.some(([source]) => source === art.full)).toBe(false)
  ctx.drawImage.mockClear()
  drawOpening(ctx, landscape, art, 99, 0)
  expect(ctx.drawImage.mock.calls.some(([source]) => source === art.full)).toBe(true)
  expect(ctx.drawImage.mock.calls.some(([source]) => source === art.photo)).toBe(false)
})

it("画像読み込み前でもタイトルと操作を表示する", () => {
  mockPath2D()
  const ctx = canvasContext()
  drawOpening(ctx, screenLayout(390, 775), null, 0, 0)
  expect(ctx.fillText.mock.calls.map(([label]) => label)).toEqual(
    expect.arrayContaining(["増田RUN 2", "スタート", "ランキング", "00000"]),
  )
  expect(ctx.drawImage).not.toHaveBeenCalled()
})
