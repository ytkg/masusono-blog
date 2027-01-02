import { useImperativeHandle } from "react"
import { act, fireEvent, render, screen } from "@testing-library/react"
import { afterEach, expect, it, vi } from "vitest"
import { canvasContext, mockPath2D } from "@/test/canvasContext"
import { leaderboard } from "../lib/leaderboard"
import { useRunDisplay } from "./useRunDisplay"

afterEach(() => {
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
})

it("描画面を端末の解像度に合わせ、タイトル・ランキング・ゲームを切り替えて描画する", () => {
  mockPath2D()
  const ctx = canvasContext()
  vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(ctx)
  let width = 390
  vi.spyOn(HTMLCanvasElement.prototype, "clientWidth", "get").mockImplementation(() => width)
  vi.spyOn(HTMLCanvasElement.prototype, "clientHeight", "get").mockReturnValue(775)
  vi.stubGlobal("devicePixelRatio", 2)
  const disconnect = vi.fn()
  vi.stubGlobal(
    "ResizeObserver",
    class {
      observe() {}
      disconnect = disconnect
    },
  )
  const frames = new Map()
  let id = 0
  vi.stubGlobal(
    "requestAnimationFrame",
    vi.fn((callback) => {
      frames.set(++id, callback)
      return id
    }),
  )
  vi.stubGlobal(
    "cancelAnimationFrame",
    vi.fn((frame) => frames.delete(frame)),
  )
  vi.spyOn(performance, "now").mockReturnValue(0)
  vi.stubGlobal("matchMedia", () => ({ matches: false }))
  const refs = {
    canvasRef: { current: null },
    imagesRef: { current: {} },
    scoreDisplayRef: { current: 10 },
  }
  const control = { current: null }
  const board = leaderboard(
    Array.from({ length: 10 }, (_, index) => ({
      rank: index + 1,
      score: 12,
      name: `選手${index + 1}`,
      rankedAt: "1/1",
    })),
    false,
    false,
  )
  function Harness({ state = "ready", showBoard = false, active = true, result = null }) {
    const display = useRunDisplay({ ...refs, active, state, high: 5, result, cooling: false, board, showBoard })
    useImperativeHandle(control, () => display, [display])
    return (
      <div style={{ padding: "16px" }}>
        <canvas ref={display.displayRef} aria-label="描画面" />
        <div
          ref={display.scrollRef}
          data-testid="scroll"
          onScroll={(event) => display.setScroll(event.currentTarget.scrollTop)}
        />
      </div>
    )
  }
  const { rerender, unmount } = render(<Harness />)
  const surface = screen.getByLabelText("描画面")
  expect([surface.width, surface.height]).toEqual([780, 1550])
  expect(ctx.setTransform).toHaveBeenCalledWith(2, 0, 0, 2, 0, 0)
  expect(refs.canvasRef.current).toBeInstanceOf(HTMLCanvasElement)
  expect(surface).not.toBe(refs.canvasRef.current)
  expect(ctx.fillText.mock.calls.map(([label]) => label)).toContain("増田RUN 2")
  expect(frames.size).toBe(1)
  act(() => {
    const [frame, callback] = frames.entries().next().value
    frames.delete(frame)
    callback(1000)
  })
  expect(frames.size).toBe(0)

  // A newly loaded image is prepared before the title is shown again.
  refs.imagesRef.current.opening = { naturalWidth: 1254, naturalHeight: 415 }
  rerender(<Harness active={false} />)
  rerender(<Harness />)
  expect(ctx.drawImage.mock.calls.some(([source]) => source === refs.imagesRef.current.opening)).toBe(true)

  ctx.fillText.mockClear()
  rerender(<Harness showBoard />)
  expect(ctx.fillText.mock.calls.map(([label]) => label)).toContain("‹　タイトルに戻る")
  const scroll = screen.getByTestId("scroll")
  expect(ctx.fillText.mock.calls.map(([label]) => label)).toContain("選手1")
  const initialY = ctx.fillText.mock.calls.find(([label]) => label === "選手3")[2]
  ctx.fillText.mockClear()
  scroll.scrollTop = 80
  fireEvent.scroll(scroll)
  expect(ctx.fillText.mock.calls.map(([label]) => label)).not.toContain("選手1")
  expect(ctx.fillText.mock.calls.find(([label]) => label === "選手3")[2]).toBeLessThan(initialY)

  ctx.fillText.mockClear()
  rerender(<Harness state="playing" />)
  expect(scroll.scrollTop).toBe(0)
  expect(ctx.fillText.mock.calls.map(([label]) => label)).toEqual(expect.arrayContaining(["ジャンプ", "00010"]))
  ctx.fillText.mockClear()
  ctx.drawImage.mockClear()
  control.current.presentRef.current(10)
  expect(ctx.fillText).not.toHaveBeenCalled()
  expect(ctx.drawImage).toHaveBeenCalledWith(refs.canvasRef.current, 0, 0, expect.any(Number), expect.any(Number))
  control.current.presentRef.current(15)
  expect(ctx.fillText.mock.calls.map(([label]) => label)).toContain("00015")

  ctx.fillText.mockClear()
  rerender(<Harness state="gameover" result="スコア 15 点" />)
  expect(ctx.fillText.mock.calls.map(([label]) => label)).toEqual(expect.arrayContaining(["GAME OVER", "スコア 15 点"]))
  ctx.fillText.mockClear()
  rerender(<Harness state="gameover" showBoard />)
  expect(ctx.fillText.mock.calls.map(([label]) => label)).toContain("‹　ゲームに戻る")
  expect(control.current.presentRef.current).toBeNull()

  width = 400
  act(() => window.dispatchEvent(new Event("resize")))
  expect(surface.width).toBe(800)
  unmount()
  expect(refs.canvasRef.current).toBeNull()
  expect(disconnect).toHaveBeenCalledOnce()
})
