import { useLayoutEffect, useRef, useState } from "react"
import { background, drawButton, drawScores, lime, text } from "../lib/screenGraphics"
import { drawOpening, introOffset, prepareOpening } from "../lib/opening"
import { drawLeaderboard } from "../lib/leaderboard"
import { screenLayout } from "../lib/screenLayout"
import { BUTTON_LABELS } from "../lib/constants"

function paintCourse(ctx, canvas, area, result) {
  const { left, top, width, height } = area
  ctx.save()
  ctx.translate(left, top)
  ctx.beginPath()
  ctx.roundRect(0, 0, width, height, 12)
  ctx.clip()
  ctx.drawImage(canvas, 0, 0, width, height)
  if (result) {
    ctx.fillStyle = "#00112caa"
    ctx.fillRect(0, 0, width, height)
    text(ctx, "GAME OVER", width / 2, height * 0.41, width * 0.09, "white", "center", true, 900)
    text(ctx, result, width / 2, height * 0.7, width * 0.036, lime)
  }
  ctx.restore()
}

function useScreenSize(displayRef) {
  const [layout, setLayout] = useState(null)
  useLayoutEffect(() => {
    const canvas = displayRef.current
    const resize = () => {
      const { clientWidth: w, clientHeight: h } = canvas
      if (!w || !h) return
      const style = getComputedStyle(canvas.parentElement)
      const dpr = Math.max(1, window.devicePixelRatio || 1)
      canvas.width = Math.round(w * dpr)
      canvas.height = Math.round(h * dpr)
      canvas.getContext("2d")?.setTransform(dpr, 0, 0, dpr, 0, 0)
      setLayout(
        screenLayout(
          w,
          h,
          {
            left: parseFloat(style.paddingLeft),
            right: parseFloat(style.paddingRight),
            bottom: parseFloat(style.paddingBottom),
          },
          window.innerHeight,
        ),
      )
    }
    resize()
    const observer = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(resize)
    observer?.observe(canvas)
    window.addEventListener("resize", resize)
    return () => {
      observer?.disconnect()
      window.removeEventListener("resize", resize)
    }
  }, [displayRef])
  return layout
}

export function useRunDisplay({
  active,
  state,
  imagesRef,
  canvasRef,
  high,
  score,
  scoreDisplayRef,
  newBest,
  cooling,
  board,
  showBoard,
}) {
  const displayRef = useRef(null)
  const layout = useScreenSize(displayRef)
  const presentRef = useRef(null)
  const introStart = useRef(null)
  const art = useRef(null)
  const scrollRef = useRef(null)
  const [scroll, setScroll] = useState(0)
  useLayoutEffect(() => {
    if (scrollRef.current) scrollRef.current.scrollTop = 0
    setScroll(0)
  }, [showBoard, layout?.landscape])
  const result =
    state === "gameover" ? `${newBest ? "自己ベスト更新！" : "スコア"} ${score.toLocaleString("ja-JP")} 点` : null

  // Keep physics and the low-resolution course on their original drawing surface.
  // Only the composited, device-resolution screen is attached to the page.
  useLayoutEffect(() => {
    canvasRef.current = document.createElement("canvas")
    return () => {
      canvasRef.current = null
    }
  }, [canvasRef])

  useLayoutEffect(() => {
    if (!active || !layout) return
    const ctx = displayRef.current.getContext("2d")
    if (!ctx) return
    if (!showBoard && state === "ready") {
      const image = imagesRef.current.opening
      if (image && art.current?.source !== image) art.current = prepareOpening(image)
      const reduced = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches
      introStart.current ??= performance.now()
      let frame
      const draw = (now) => {
        const offset = reduced ? 0 : introOffset(now - introStart.current)
        drawOpening(ctx, layout, art.current, high, offset)
        if (offset > 0) frame = requestAnimationFrame(draw)
      }
      draw(performance.now())
      return () => cancelAnimationFrame(frame)
    }

    background(ctx, layout.width, layout.height)
    if (showBoard) {
      drawLeaderboard(ctx, layout.board, board, scroll)
      const back = layout.back
      if (state === "ready" || !layout.landscape)
        text(ctx, state === "ready" ? "‹　タイトルに戻る" : "‹　ゲームに戻る", back.left + 100, back.top + 24, 15, lime)
      return
    }
    drawButton(ctx, layout.action, BUTTON_LABELS[state], cooling)
    if (!layout.landscape) drawLeaderboard(ctx, layout.inline, board, scroll)
    // Do not repaint or remeasure the leaderboard on every animation frame.
    let lastScore
    const present = (current) => {
      if (lastScore !== current) {
        const box = layout.scores
        ctx.save()
        ctx.beginPath()
        ctx.rect(box.left, box.top, box.width, box.height)
        ctx.clip()
        background(ctx, layout.width, layout.height)
        drawScores(ctx, layout, current, high)
        ctx.restore()
        lastScore = current
      }
      paintCourse(ctx, canvasRef.current, layout.course, result)
    }
    present(scoreDisplayRef.current)
    presentRef.current = present
    return () => {
      presentRef.current = null
    }
  }, [active, layout, showBoard, state, board, scroll, imagesRef, canvasRef, high, result, cooling, scoreDisplayRef])

  return { displayRef, layout, presentRef, scrollRef, setScroll }
}
