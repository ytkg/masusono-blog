import { useCallback, useEffect, useMemo } from "react"
import { createCollisionTest } from "../lib/collision"
import {
  CFG,
  RESTART_DELAY_MS,
  drawCloud,
  drawCoast,
  drawGulls,
  drawObstacles,
  drawPlayer,
  drawRunnerEffects,
  getNow,
  maybeSpawnCloud,
  maybeSpawnObstacle,
  persistHighScore,
  resizeCanvas,
  updateClouds,
  updateObstacles,
  updatePlayer,
  updateScoreDisplay,
  updateSpeed,
} from "../lib"

const FRAME_MS = 1000 / 60

export const useMasudaRunLoop = ({
  active = true,
  state,
  high,
  setHigh,
  setScore,
  setState,
  setRestartReadyAt,
  refs,
}) => {
  const {
    scoreRef,
    scoreDisplayRef,
    restartReadyAtRef,
    worldRef,
    canvasRef,
    canvasWrapRef,
    scaleRef,
    imagesRef,
    reqRef,
    presentRef,
  } = refs
  const collides = useMemo(() => createCollisionTest(), [])
  const update = useCallback(
    (dt, W, reducedMotion) => {
      const w = worldRef.current
      if (state !== "playing") return false

      updateSpeed(w, dt)
      updatePlayer(w)
      maybeSpawnObstacle(w, W, dt)
      updateObstacles(w)
      maybeSpawnCloud(w, W, dt)
      updateClouds(w)

      const p = w.player
      if (p.spin > 0) p.spin = Math.max(0, p.spin - dt)
      for (const o of w.obstacles) {
        if (collides(p, o, imagesRef.current, reducedMotion ? 0 : w.t)) {
          const newHigh = Math.max(high, Math.floor(scoreRef.current))
          if (newHigh !== high) {
            setHigh(newHigh)
            persistHighScore(newHigh)
          }
          const readyAt = getNow() + RESTART_DELAY_MS
          restartReadyAtRef.current = readyAt
          setRestartReadyAt(readyAt)
          setState("gameover")
          return false
        }
      }

      scoreRef.current += w.speed * dt * 0.01
      return true
    },
    [state, high, setHigh, setState, setRestartReadyAt, restartReadyAtRef, scoreRef, worldRef, imagesRef, collides],
  )

  const draw = useCallback(
    (ctx, W, H, reducedMotion) => {
      const w = worldRef.current
      ctx.clearRect(0, 0, W, H)

      if (state === "ready") return
      // The score accumulates speed * FRAME_MS * 0.01 per step.
      const distance = scoreRef.current / (FRAME_MS * 0.01)
      const time = reducedMotion ? 0 : w.t
      drawCoast(ctx, imagesRef.current.coast, reducedMotion ? 0 : distance)
      for (const c of w.clouds) {
        ctx.save()
        ctx.globalAlpha = c.alpha
        ctx.filter = "blur(3px)"
        drawCloud(ctx, c.x, c.y, c.w, c.h, c.shape)
        ctx.restore()
      }
      drawGulls(ctx, time)
      drawRunnerEffects(ctx, w, distance, reducedMotion)
      drawObstacles(ctx, w.obstacles, imagesRef.current)
      drawPlayer(ctx, w.player, imagesRef.current, time)
      updateScoreDisplay(scoreRef, scoreDisplayRef, setScore)
    },
    [state, scoreRef, scoreDisplayRef, setScore, worldRef, imagesRef],
  )

  useEffect(() => {
    if (state === "ready") return
    const resize = () => {
      const wrap = canvasWrapRef.current
      const canvas = canvasRef.current
      if (!wrap || !canvas) return
      resizeCanvas(wrap, canvas, scaleRef)
    }
    resize()
    const observer = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(resize)
    if (observer && canvasWrapRef.current) observer.observe(canvasWrapRef.current)
    window.addEventListener("resize", resize)
    window.addEventListener("orientationchange", resize)
    return () => {
      observer?.disconnect()
      window.removeEventListener("resize", resize)
      window.removeEventListener("orientationchange", resize)
    }
  }, [canvasRef, canvasWrapRef, scaleRef, state])

  useEffect(() => {
    if (!active || state === "ready") return
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext("2d")
    if (!ctx) return
    const motion = window.matchMedia?.("(prefers-reduced-motion: reduce)")
    let last = performance.now()
    let accumulated = 0
    const loop = (now) => {
      const dt = Math.max(0, Math.min(100, now - last))
      last = now
      accumulated += dt
      // Physics values are per 60 Hz step, regardless of the display refresh rate.
      while (accumulated + 1e-6 >= FRAME_MS) {
        accumulated -= FRAME_MS
        if (!update(FRAME_MS, CFG.BASE_W, motion?.matches)) {
          accumulated = 0
          break
        }
      }
      ctx.setTransform(scaleRef.current, 0, 0, scaleRef.current, 0, 0)
      draw(ctx, CFG.BASE_W, CFG.BASE_H, motion?.matches)
      presentRef?.current?.(scoreDisplayRef.current)
      reqRef.current = requestAnimationFrame(loop)
    }
    reqRef.current = requestAnimationFrame(loop)
    return () => {
      if (reqRef.current) cancelAnimationFrame(reqRef.current)
      reqRef.current = null
    }
  }, [active, state, canvasRef, draw, update, scaleRef, reqRef, presentRef, scoreDisplayRef])
}
