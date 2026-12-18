import { landscape, wideLandscape } from "./layout"
import GameScoreboard from "./GameScoreboard"
import GamePrimaryAction from "./GamePrimaryAction"
import { useCallback, useEffect, useId, useRef, useState } from "react"
import Box from "@mui/material/Box"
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
import { focusVisibleInsetSx } from "@/shared/styles/focusStyles"

const sources = { coast, opening, player, jump, tuck, short: obsShortSrc, tall: obsTallSrc }

const containerSx = {
  display: "flex",
  flexDirection: "column",
  gap: 1.5,
  boxSizing: "border-box",
  pt: 2,
  pl: "max(16px, env(safe-area-inset-left))",
  pr: "max(16px, env(safe-area-inset-right))",
  pb: "max(16px, env(safe-area-inset-bottom))",
  width: "100%",
  height: "100%",
  minHeight: 0,
  [landscape]: {
    pt: 1,
    pb: "max(8px, env(safe-area-inset-bottom))",
    gap: 1,
    overflowY: "auto",
    overscrollBehavior: "contain",
  },
}

const playAreaSx = {
  display: "contents",
  [landscape]: {
    display: "grid",
    gridTemplateColumns: "minmax(0, 1fr) minmax(148px, 38%)",
    gridTemplateRows: "minmax(0, 1fr) auto",
    alignItems: "center",
    gap: 1,
    flexShrink: 0,
    minHeight: 0,
    maxHeight: "100%",
    "& canvas, & button": { touchAction: "none" },
  },
  [wideLandscape]: {
    gridTemplateColumns: "minmax(0, 1fr) clamp(160px, 23%, 240px)",
  },
}

const canvasWrapSx = {
  width: "100%",
  [landscape]: { gridArea: "1 / 1 / 2 / -1", maxHeight: "100%" },
  [wideLandscape]: { gridArea: "1 / 1 / -1 / 2" },
  aspectRatio: `${CFG.BASE_W} / ${CFG.BASE_H}`,
  flex: "0 1 auto",
  minHeight: 0,
  display: "flex",
  justifyContent: "center",
  alignItems: "center",
}

const canvasFrameSx = {
  position: "relative",
  width: "fit-content",
  maxWidth: "100%",
  borderRadius: 3,
  overflow: "hidden",
  "& canvas": focusVisibleInsetSx,
}

const canvasStyle = { width: "100%", height: "auto", display: "block" }

export default function MasudaRunGame({
  rankings,
  rankingsLoading,
  rankingsError,
  rankingsFetchError,
  onScoreSubmit,
  containerRef,
  rankingsRef,
  onScroll,
}) {
  const registerLoadingTask = useAppLoading()
  const appActive = useAppActive()
  const pageVisible = usePageVisible()
  const active = appActive && pageVisible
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
    if (containerRef?.current) containerRef.current.scrollTop = 0
    world.current = createInitialWorld()
    scoreRef.current = 0
    scoreDisplayRef.current = 0
    setRoundBest(high)
    setScore(0)
    restartReadyAtRef.current = 0
    setRestartReadyAt(0)
    roundIdRef.current += 1
    setState("playing")
  }, [state, active, high, containerRef])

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

  useMasudaRunInput({ active, state, canvasRef, startOrRestart, doJump })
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

  const restartCooling = state === "gameover" && restartReadyAt > 0
  const handlePrimaryAction = useCallback(() => {
    if (state === "playing") {
      doJump()
    } else {
      startOrRestart()
    }
  }, [state, doJump, startOrRestart])

  return (
    <Box ref={containerRef} onScroll={onScroll} className="masuda-run" sx={containerSx}>
      <Box sx={playAreaSx}>
        <GameScoreboard score={score} high={high} />
        <Box ref={canvasWrapRef} sx={canvasWrapSx}>
          <Box className="run-scene" sx={canvasFrameSx}>
            <canvas
              ref={canvasRef}
              width={CFG.BASE_W}
              height={CFG.BASE_H}
              role="img"
              aria-label="増田RUN 2のゲーム画面"
              aria-describedby={instructionsId}
              tabIndex={0}
              style={canvasStyle}
            />
            <RunOverlay active={appActive} state={state} score={score} newBest={score > roundBest} />
          </Box>
        </Box>
        <GamePrimaryAction state={state} restartCooling={restartCooling} onAction={handlePrimaryAction} />
      </Box>
      <span hidden id={instructionsId}>
        タップまたはスペース/↑でジャンプ。空中でもう一度押すと二段ジャンプ。
      </span>
      <MasudaRunRankings
        rankingsRef={rankingsRef}
        rankings={rankings}
        isLoading={rankingsLoading}
        hasError={rankingsError}
        error={rankingsFetchError}
      />
    </Box>
  )
}
