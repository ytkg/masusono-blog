import { useRunDisplay } from "../hooks/useRunDisplay"
import { leaderboard } from "../lib/leaderboard"
import { screenLayout } from "../lib/screenLayout"
import "./run.css"
import GameScoreboard from "./GameScoreboard"
import GamePrimaryAction from "./GamePrimaryAction"
import { useCallback, useEffect, useId, useMemo, useRef, useState } from "react"
import coast from "../assets/coast.jpg"
import opening from "../assets/opening.jpg"
import player from "../assets/runner.png"
import jump from "../assets/jump.png"
import tuck from "../assets/tuck.png"
import RunOverlay from "./RunOverlay"
import obsShortSrc from "../assets/other1.webp"
import obsTallSrc from "../assets/other2.webp"
import { useMasudaRunAssets } from "../hooks/useMasudaRunAssets"
import { useMasudaRunInput } from "../hooks/useMasudaRunInput"
import { useMasudaRunLoop } from "../hooks/useMasudaRunLoop"
import { useMasudaRunRestartCooldown } from "../hooks/useMasudaRunRestartCooldown"
import MasudaRunRankings from "./MasudaRunRankings"
import { CFG, createInitialWorld, getNow, getStoredHighScore } from "../lib"
import { useAppLoading } from "../../shared/AppsLoadingContext"
import usePageVisible from "@/shared/hooks/usePageVisible"
import { useAppActive } from "../../shared/AppActivityContext"

const sources = { coast, opening, player, jump, tuck, short: obsShortSrc, tall: obsTallSrc }

export default function MasudaRunGame({
  rankings,
  rankingsLoading,
  rankingsError,
  rankingsFetchError,
  onScoreSubmit,
  rankingsOpen = false,
  onRankingsChange,
  onStart,
}) {
  const registerLoadingTask = useAppLoading()
  const appActive = useAppActive()
  const pageVisible = usePageVisible()
  const visible = appActive && pageVisible
  const active = visible && !rankingsOpen
  const instructionsId = useId()
  const canvasRef = useRef(null)
  const canvasWrapRef = useRef(null)
  const scaleRef = useRef(1)
  const reqRef = useRef(null)
  const [state, setState] = useState("ready")
  const scoreRef = useRef(0)
  const scoreDisplayRef = useRef(0)
  const [score, setScore] = useState(0)
  const [high, setHigh] = useState(() => getStoredHighScore())
  const [roundBest, setRoundBest] = useState(high)
  const restartReadyAtRef = useRef(0)
  const [restartReadyAt, setRestartReadyAt] = useState(0)
  const roundIdRef = useRef(0)
  const submittedRoundIdRef = useRef(0)
  const rankingsLoadingTaskRef = useRef(null)

  const world = useRef(createInitialWorld())

  const imagesRef = useMasudaRunAssets(sources, registerLoadingTask)

  useEffect(() => {
    if (rankingsLoading && !rankingsLoadingTaskRef.current) {
      let finishLoading
      const task = new Promise((resolve) => {
        finishLoading = resolve
      })
      rankingsLoadingTaskRef.current = finishLoading
      registerLoadingTask?.(task)
    }

    if (!rankingsLoading && rankingsLoadingTaskRef.current) {
      rankingsLoadingTaskRef.current()
      rankingsLoadingTaskRef.current = null
    }
  }, [rankingsLoading, registerLoadingTask])

  const startOrRestart = useCallback(() => {
    if (!active) return
    const now = getNow()
    if (state === "gameover" && now < restartReadyAtRef.current) return
    onStart?.()
    world.current = createInitialWorld()
    scoreRef.current = 0
    scoreDisplayRef.current = 0
    setRoundBest(high)
    setScore(0)
    restartReadyAtRef.current = 0
    setRestartReadyAt(0)
    roundIdRef.current += 1
    setState("playing")
  }, [state, active, high, onStart])

  const doJump = useCallback(() => {
    if (!active || state !== "playing") return
    const p = world.current.player
    if (p.jumps < CFG.MAX_JUMPS) {
      p.vy = CFG.JUMP_VY
      p.onGround = false
      p.jumps += 1
      if (p.jumps === 2) p.spin = CFG.SPIN_MS
    }
  }, [state, active])

  useEffect(() => {
    if (state !== "gameover") return
    const roundId = roundIdRef.current
    if (submittedRoundIdRef.current === roundId) return

    submittedRoundIdRef.current = roundId
    const finalScore = Math.floor(scoreRef.current)
    if (!onScoreSubmit || finalScore <= 0) return

    onScoreSubmit(finalScore).catch(() => {
      // 登録失敗時はゲーム体験を止めない
    })
  }, [state, onScoreSubmit])

  useMasudaRunRestartCooldown(state, restartReadyAt, restartReadyAtRef, setRestartReadyAt)

  const restartCooling = state === "gameover" && restartReadyAt > 0
  const resultLabel = score > roundBest ? "自己ベスト更新！" : "スコア"
  const result = state === "gameover" ? `${resultLabel} ${score.toLocaleString("ja-JP")} 点` : null
  const board = useMemo(
    () => leaderboard(rankings, rankingsLoading, rankingsError, rankingsFetchError),
    [rankings, rankingsLoading, rankingsError, rankingsFetchError],
  )
  const { displayRef, layout, presentRef, scrollRef, setScroll } = useRunDisplay({
    active: visible,
    state,
    imagesRef,
    canvasRef,
    high,
    scoreDisplayRef,
    result,
    cooling: restartCooling,
    board,
    showBoard: rankingsOpen,
  })
  const screen = layout ?? screenLayout(390, 775)
  const ready = state === "ready"
  useMasudaRunInput({ active, state, canvasRef: canvasWrapRef, startOrRestart, doJump })
  const loopRefs = {
    scoreRef,
    scoreDisplayRef,
    restartReadyAtRef,
    worldRef: world,
    canvasRef,
    canvasWrapRef,
    scaleRef,
    imagesRef,
    reqRef,
    presentRef,
  }

  useMasudaRunLoop({
    active,
    state,
    high,
    setHigh,
    setScore,
    setState,
    setRestartReadyAt,
    refs: loopRefs,
  })

  const handlePrimaryAction = useCallback(() => {
    if (state === "playing") {
      doJump()
    } else {
      startOrRestart()
    }
  }, [state, doJump, startOrRestart])

  return (
    <div className="masuda-run">
      <canvas ref={displayRef} aria-hidden="true" />
      {/* Native controls and the scrollable table share coordinates with their canvas drawings. */}
      <div
        ref={canvasWrapRef}
        className="run-course"
        role="img"
        aria-label="増田RUN 2のゲーム画面"
        aria-describedby={instructionsId}
        tabIndex={0}
        hidden={rankingsOpen}
        style={ready ? { inset: 0 } : screen.course}
      />
      <span hidden id={instructionsId}>
        タップまたはスペース/↑でジャンプ。空中でもう一度押すと二段ジャンプ。
      </span>
      {!rankingsOpen && (
        <>
          <GameScoreboard score={score} high={high} />
          <RunOverlay result={result} />
          <GamePrimaryAction
            state={state}
            area={ready ? screen.start : screen.action}
            restartCooling={restartCooling}
            onAction={handlePrimaryAction}
          />
          {ready && (
            <button type="button" className="run-control" style={screen.link} onClick={() => onRankingsChange(true)}>
              ランキング
            </button>
          )}
        </>
      )}
      {(rankingsOpen || (!ready && !screen.landscape)) && (
        <MasudaRunRankings
          area={rankingsOpen ? screen.board : screen.inline}
          model={board}
          scrollRef={scrollRef}
          onScroll={(event) => setScroll(event.currentTarget.scrollTop)}
        />
      )}
      {rankingsOpen && (ready || !screen.landscape) && (
        <button type="button" className="run-control" style={screen.back} onClick={() => onRankingsChange(false)}>
          {ready ? "タイトルに戻る" : "ゲームに戻る"}
        </button>
      )}
    </div>
  )
}
