import { act, fireEvent, render, screen, waitFor } from "@testing-library/react"
import { useEffect } from "react"
import { afterEach, describe, expect, it, vi } from "vitest"
import { canvasContext, mockPath2D } from "@/test/canvasContext"
import MasudaRunGame from "./MasudaRunGame"
import { AppsLoadingProvider } from "../../shared/AppsLoadingContext"
import { AppActivityProvider } from "../../shared/AppActivityContext"

vi.mock("../assets/runner.png", () => ({ default: "/player.png" }))
vi.mock("../assets/other1.webp", () => ({ default: "/short.png" }))
vi.mock("../assets/other2.webp", () => ({ default: "/tall.png" }))

vi.mock("../hooks/useMasudaRunAssets", () => {
  const imagesRef = { current: {} }
  return { useMasudaRunAssets: vi.fn(() => imagesRef) }
})

vi.mock("../hooks/useMasudaRunInput", () => ({
  useMasudaRunInput: vi.fn(() => ({
    onPrimaryPointerDown: vi.fn(),
    onPrimaryClick: vi.fn(() => true),
  })),
}))

vi.mock("../hooks/useMasudaRunRestartCooldown", () => ({
  useMasudaRunRestartCooldown: vi.fn(),
}))

const { useMasudaRunLoopMock } = vi.hoisted(() => ({
  useMasudaRunLoopMock: vi.fn(),
}))

vi.mock("../hooks/useMasudaRunLoop", () => ({
  useMasudaRunLoop: useMasudaRunLoopMock,
}))

vi.mock("./MasudaRunRankings", () => ({
  default: ({ model, onScroll, scrollRef }) => (
    <div ref={scrollRef} onScroll={onScroll} data-testid="rankings">{`rankings:${model.rows.length}`}</div>
  ),
}))

vi.mock("../lib", async () => {
  const actual = await vi.importActual("../lib")
  return {
    ...actual,
    CFG: { ...actual.CFG, BASE_W: 900, BASE_H: 300, MAX_JUMPS: 2, JUMP_VY: -11, SPIN_MS: 500 },
    createInitialWorld: vi.fn(() => ({
      player: { vy: 0, onGround: true, jumps: 0, spin: 0 },
    })),
    getStoredHighScore: vi.fn(() => 42),
    getNow: vi.fn(() => 1000),
  }
})

describe("MasudaRunGame", () => {
  afterEach(() => vi.restoreAllMocks())

  it("非表示タブでは開始・入力・RAFを停止し、復帰時は同じラウンドを再開する", async () => {
    useMasudaRunLoopMock.mockReset()
    const { useMasudaRunInput } = await import("../hooks/useMasudaRunInput")
    const visibility = vi.spyOn(document, "visibilityState", "get").mockReturnValue("hidden")
    const game = (active) => (
      <AppActivityProvider value={active}>
        <MasudaRunGame rankings={[]} rankingsLoading={false} rankingsError={false} />
      </AppActivityProvider>
    )
    const { rerender } = render(game(true))
    const lastLoop = () => useMasudaRunLoopMock.mock.calls.at(-1)[0]
    expect(lastLoop().active).toBe(false)
    expect(useMasudaRunInput.mock.calls.at(-1)[0].active).toBe(false)
    fireEvent.click(screen.getByRole("button", { name: "スタート" }))
    expect(screen.getByRole("button", { name: "スタート" })).toBeInTheDocument()

    const changeVisibility = (state) => {
      visibility.mockReturnValue(state)
      act(() => document.dispatchEvent(new Event("visibilitychange")))
    }
    changeVisibility("visible")
    expect(lastLoop().active).toBe(true)
    fireEvent.click(screen.getByRole("button", { name: "スタート" }))
    const world = lastLoop().refs.worldRef.current
    changeVisibility("hidden")
    expect(lastLoop().active).toBe(false)
    expect(useMasudaRunInput.mock.calls.at(-1)[0].active).toBe(false)
    fireEvent.click(screen.getByRole("button", { name: "ジャンプ" }))
    expect(world.player.jumps).toBe(0)
    changeVisibility("visible")
    expect(lastLoop().active).toBe(true)
    fireEvent.click(screen.getByRole("button", { name: "ジャンプ" }))
    expect(world.player.jumps).toBe(1)
    expect(lastLoop().refs.worldRef.current).toBe(world)

    rerender(game(false))
    changeVisibility("hidden")
    changeVisibility("visible")
    expect(lastLoop().active).toBe(false)
  })

  it("操作不可の間はボタンでも開始・ジャンプせず、再開時は同じラウンドを維持する", () => {
    useMasudaRunLoopMock.mockReset()
    const game = (active) => (
      <AppActivityProvider value={active}>
        <MasudaRunGame rankings={[]} rankingsLoading={false} rankingsError={false} />
      </AppActivityProvider>
    )
    const { rerender } = render(game(false))
    fireEvent.click(screen.getByRole("button", { name: "スタート" }))
    expect(screen.getByRole("button", { name: "スタート" })).toBeInTheDocument()
    rerender(game(true))
    fireEvent.click(screen.getByRole("button", { name: "スタート" }))
    const player = useMasudaRunLoopMock.mock.calls.at(-1)[0].refs.worldRef.current.player
    rerender(game(false))
    fireEvent.click(screen.getByRole("button", { name: "ジャンプ" }))
    expect(player.jumps).toBe(0)
    rerender(game(true))
    fireEvent.click(screen.getByRole("button", { name: "ジャンプ" }))
    expect(player.jumps).toBe(1)
    expect(useMasudaRunLoopMock.mock.calls.at(-1)[0].refs.worldRef.current.player).toBe(player)
  })

  it("タイトルではランキングをボタンから開き、開始後はコース下に表示する", async () => {
    useMasudaRunLoopMock.mockReset()
    render(
      <MasudaRunGame rankings={[{ rank: 1 }]} rankingsLoading={false} rankingsError={false} onScoreSubmit={vi.fn()} />,
    )

    expect(screen.getByRole("button", { name: "ランキング" })).toBeInTheDocument()
    expect(screen.getByText("スコア")).toHaveTextContent("スコア 00000")
    expect(screen.getByText("ハイスコア")).toHaveTextContent("ハイスコア 00042")
    expect(screen.queryByText("rankings:1")).not.toBeInTheDocument()
    const canvas = screen.getByRole("img", { name: "増田RUN 2のゲーム画面" })
    expect(canvas).toHaveAttribute("tabindex", "0")
    expect(screen.getByText(/スペース\/↑でジャンプ/)).not.toBeVisible()
    expect(canvas).toHaveAccessibleDescription(/スペース\/↑でジャンプ/)

    act(() => {
      fireEvent.click(screen.getByRole("button", { name: "スタート" }))
    })

    expect(screen.getByRole("button", { name: "ジャンプ" })).toBeInTheDocument()
    expect(screen.getByText("rankings:1")).toBeInTheDocument()
  })

  it("gameover になったラウンドでスコア送信する", async () => {
    useMasudaRunLoopMock.mockReset()
    const onScoreSubmit = vi.fn().mockResolvedValue(undefined)
    useMasudaRunLoopMock.mockImplementation(({ state, setState, setScore, setHigh, refs }) => {
      const scoreRef = refs.scoreRef
      useEffect(() => {
        if (state === "playing") {
          scoreRef.current = 88
          setScore(88)
          setHigh(88)
          setState("gameover")
        }
      }, [state, setState, scoreRef, setHigh, setScore])
    })

    render(<MasudaRunGame rankings={[]} rankingsLoading={false} rankingsError={false} onScoreSubmit={onScoreSubmit} />)

    act(() => {
      fireEvent.click(screen.getByRole("button", { name: "スタート" }))
    })

    await waitFor(() => {
      expect(onScoreSubmit).toHaveBeenCalledWith(88)
    })
    expect(screen.getByRole("status")).toHaveTextContent("自己ベスト更新！ 88 点")
    expect(screen.getByRole("button", { name: "リスタート" })).toBeInTheDocument()
  })

  it("cooldown 中はリスタートを無効化する", async () => {
    useMasudaRunLoopMock.mockReset()
    const { getNow } = await import("../lib")
    vi.mocked(getNow).mockReturnValue(100)
    useMasudaRunLoopMock.mockImplementation(({ state, setState, setRestartReadyAt }) => {
      useEffect(() => {
        if (state === "playing") {
          setRestartReadyAt(999)
          setState("gameover")
        }
      }, [state, setState, setRestartReadyAt])
    })

    render(<MasudaRunGame rankings={[]} rankingsLoading={false} rankingsError={false} onScoreSubmit={vi.fn()} />)
    act(() => {
      fireEvent.click(screen.getByRole("button", { name: "スタート" }))
    })

    expect(await screen.findByRole("button", { name: "リスタート" })).toBeDisabled()
  })
  it("pointer操作後の抑止されたclickではジャンプを重ねない", () => {
    useMasudaRunLoopMock.mockReset()
    render(<MasudaRunGame rankings={[]} rankingsLoading={false} rankingsError={false} />)
    fireEvent.pointerDown(screen.getByRole("button", { name: "スタート" }))
    fireEvent.click(screen.getByRole("button", { name: "ジャンプ" }), { detail: 1 })
    const player = useMasudaRunLoopMock.mock.calls.at(-1)[0].refs.worldRef.current.player
    expect(player.jumps).toBe(0)
    fireEvent.click(screen.getByRole("button", { name: "ジャンプ" }))
    expect(player.jumps).toBe(1)
  })
  it("二段ジャンプで回転し、三段目の入力を加算しない", () => {
    useMasudaRunLoopMock.mockReset()
    render(<MasudaRunGame rankings={[]} rankingsLoading={false} rankingsError={false} />)
    fireEvent.click(screen.getByRole("button", { name: "スタート" }))
    const player = useMasudaRunLoopMock.mock.calls.at(-1)[0].refs.worldRef.current.player
    fireEvent.click(screen.getByRole("button", { name: "ジャンプ" }))
    expect(player.jumps).toBe(1)
    expect(player.spin).toBe(0)
    fireEvent.click(screen.getByRole("button", { name: "ジャンプ" }))
    expect(player.jumps).toBe(2)
    expect(player.spin).toBe(500)
    fireEvent.click(screen.getByRole("button", { name: "ジャンプ" }))
    expect(player.jumps).toBe(2)
  })

  it.each([0, -1])("終了スコア%sでは登録を送信しない", (score) => {
    useMasudaRunLoopMock.mockReset()
    useMasudaRunLoopMock.mockImplementation(({ state, setState, refs }) => {
      useEffect(() => {
        if (state === "playing") {
          refs.scoreRef.current = score
          setState("gameover")
        }
      }, [state, setState, refs.scoreRef])
    })
    const submit = vi.fn()
    render(<MasudaRunGame rankings={[]} rankingsLoading={false} rankingsError={false} onScoreSubmit={submit} />)
    fireEvent.click(screen.getByRole("button", { name: "スタート" }))
    expect(screen.getByRole("button", { name: "リスタート" })).toBeInTheDocument()
    expect(submit).not.toHaveBeenCalled()
  })

  it("スコア登録が失敗しても再プレイでき、同じラウンドを再送しない", async () => {
    useMasudaRunLoopMock.mockReset()
    useMasudaRunLoopMock.mockImplementation(({ state, setState, refs }) => {
      useEffect(() => {
        if (state === "playing") {
          refs.scoreRef.current = 88.9
          setState("gameover")
        }
      }, [state, setState, refs.scoreRef])
    })
    const submit = vi.fn().mockRejectedValue(new Error("offline"))
    const game = (onScoreSubmit) => (
      <MasudaRunGame rankings={[]} rankingsLoading={false} rankingsError={false} onScoreSubmit={onScoreSubmit} />
    )
    const { rerender } = render(game(submit))
    fireEvent.click(screen.getByRole("button", { name: "スタート" }))
    await waitFor(() => expect(submit).toHaveBeenCalledOnce())
    expect(submit).toHaveBeenCalledWith(88)
    const replacement = vi.fn().mockResolvedValue(undefined)
    rerender(game(replacement))
    expect(replacement).not.toHaveBeenCalled()
    fireEvent.click(screen.getByRole("button", { name: "リスタート" }))
    await waitFor(() => expect(replacement).toHaveBeenCalledOnce())
    expect(submit).toHaveBeenCalledOnce()
  })
})

it("ランキングの読み込みを起動時の待機処理へ伝え、開閉操作を通知する", async () => {
  useMasudaRunLoopMock.mockReset()
  mockPath2D()
  const ctx = canvasContext()
  vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(ctx)
  vi.spyOn(HTMLCanvasElement.prototype, "clientWidth", "get").mockReturnValue(390)
  vi.spyOn(HTMLCanvasElement.prototype, "clientHeight", "get").mockReturnValue(775)
  const register = vi.fn()
  const onRankingsChange = vi.fn()
  const element = (loading, open) => (
    <AppsLoadingProvider value={register}>
      <MasudaRunGame
        rankings={[{ rank: 1, score: 123, name: "選手", rankedAt: "1/1" }]}
        rankingsLoading={loading}
        rankingsError={false}
        rankingsOpen={open}
        onRankingsChange={onRankingsChange}
      />
    </AppsLoadingProvider>
  )
  const { rerender } = render(element(true, false))
  expect(register).toHaveBeenCalledOnce()
  let loaded = false
  register.mock.calls[0][0].then(() => {
    loaded = true
  })
  await Promise.resolve()
  expect(loaded).toBe(false)
  rerender(element(false, false))
  await waitFor(() => expect(loaded).toBe(true))
  fireEvent.click(screen.getByRole("button", { name: "ランキング" }))
  expect(onRankingsChange).toHaveBeenLastCalledWith(true)
  rerender(element(false, true))
  expect(screen.queryByRole("button", { name: "スタート" })).not.toBeInTheDocument()
  const initialY = ctx.fillText.mock.calls.findLast(([label]) => label === "選手")[2]
  ctx.fillText.mockClear()
  fireEvent.scroll(screen.getByTestId("rankings"), { target: { scrollTop: 20 } })
  expect(ctx.fillText.mock.calls.find(([label]) => label === "選手")[2]).toBeLessThan(initialY)
  fireEvent.click(screen.getByRole("button", { name: "タイトルに戻る" }))
  expect(onRankingsChange).toHaveBeenLastCalledWith(false)
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
})
