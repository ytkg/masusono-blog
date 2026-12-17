import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react"
import { useAppActive } from "../shared/AppActivityContext"
import { BONUS, initialGame, isGameOver, startGame, stopGame, wager } from "./game"
import { REELS, SIZE, SYMBOLS, winningLines, wrap } from "./reels"
import SlotMeter from "./SlotMeter"
import SlotHelp from "./SlotHelp"
import "./slot.css"

const reelNames = ["左", "中", "右"]

export default function MasudaSlotGame() {
  const [game, setGame] = useState(initialGame)
  const [help, setHelp] = useState(false)
  const [auto, setAuto] = useState(false)
  const [visible, setVisible] = useState(() => typeof document === "undefined" || !document.hidden)
  const [settling, setSettling] = useState(false)
  const appActive = useAppActive()
  const active = appActive && visible && !help
  const strips = useRef([])
  const phases = useRef([1, 1, 1])
  const paused = !active

  useEffect(() => {
    const changed = () => setVisible(!document.hidden)
    document.addEventListener("visibilitychange", changed)
    return () => document.removeEventListener("visibilitychange", changed)
  }, [])

  useLayoutEffect(() => {
    for (let reel = 0; reel < 3; reel++) {
      const node = strips.current[reel]
      if (!node) continue
      if (game.stops[reel] === -1) {
        phases.current[reel] = wrap(phases.current[reel])
        node.style.transition = "none"
      } else {
        const from = phases.current[reel]
        const position = Math.ceil(from) + wrap(game.stops[reel] - wrap(Math.ceil(from)))
        phases.current[reel] = position
        node.style.transition = "transform 140ms ease-out"
      }
      node.style.transform = `translateY(calc(${-SIZE - phases.current[reel] + 1} * var(--slot-cell)))`
    }
  }, [game.stops])

  useLayoutEffect(() => {
    if (!game.spinning || !active) return
    let cancelled = false
    let frame
    let previous
    function animate(now) {
      if (cancelled) return
      const elapsed = previous === undefined ? 0 : Math.min(now - previous, 50)
      previous = now
      game.stops.forEach((position, reel) => {
        if (position !== -1) return
        phases.current[reel] = wrap(phases.current[reel] + (elapsed * SIZE) / 800)
        strips.current[reel].style.transform =
          `translateY(calc(${-SIZE - phases.current[reel] + 1} * var(--slot-cell)))`
      })
      frame = requestAnimationFrame(animate)
    }
    frame = requestAnimationFrame(animate)
    return () => {
      cancelled = true
      cancelAnimationFrame(frame)
    }
  }, [game.spinning, game.stops, active])

  useEffect(() => {
    if (!settling) return
    const timer = setTimeout(() => setSettling(false), 160)
    return () => clearTimeout(timer)
  }, [settling, game.stops])

  const start = useCallback(() => {
    if (!active || settling) return
    const rolls = [Math.random(), Math.random()]
    setGame((current) => {
      let index = 0
      return startGame(current, () => rolls[index++])
    })
  }, [active, settling])

  const stop = useCallback(
    (reel) => {
      if (!active || !game.spinning || game.stops[reel] !== -1) return
      const press = wrap(Math.ceil(phases.current[reel]))
      setGame((current) => stopGame(current, reel, press))
      setSettling(true)
    },
    [active, game.spinning, game.stops],
  )

  useEffect(() => {
    if (!active) return
    function keydown(event) {
      if (
        event.repeat ||
        event.altKey ||
        event.ctrlKey ||
        event.metaKey ||
        event.target.closest?.("input, textarea, select, a")
      )
        return
      if (event.code === "Space" && !event.target.closest?.("button")) {
        event.preventDefault()
        start()
      }
      const reel = ["Digit1", "Digit2", "Digit3"].indexOf(event.code)
      if (reel !== -1) {
        event.preventDefault()
        stop(reel)
      }
    }
    window.addEventListener("keydown", keydown)
    return () => window.removeEventListener("keydown", keydown)
  }, [active, start, stop])

  useEffect(() => {
    if (!auto || !game.bonus || !active || settling) return
    const timer = setTimeout(
      () => {
        if (!game.spinning) start()
        else {
          const reel = game.stops.indexOf(-1)
          const press = wrap(Math.ceil(phases.current[reel]))
          setGame((current) => stopGame(current, reel, press))
          setSettling(true)
        }
      },
      game.spinning ? 240 : 400,
    )
    return () => clearTimeout(timer)
  }, [auto, game.bonus, game.spinning, game.stops, active, settling, start])

  useEffect(() => {
    if (!game.bonus) setAuto(false)
  }, [game.bonus])

  const over = isGameOver(game)
  const wins = game.spins && !game.spinning && !settling ? winningLines(game.stops) : []
  return (
    <section className="masuda-slot" aria-label="増田の野望 スロットゲーム">
      <div
        className="slot-console"
        data-mode={game.bonus || (game.pending ? "pending" : game.ambition ? "ambition" : "normal")}
      >
        <div className="slot-mode">
          <strong>{game.bonus ? game.bonus + " BONUS" : game.ambition ? "野望タイム" : "通常"}</strong>
          {game.ambition > 0 && <span>残り {game.ambition} G</span>}
          <span>
            {game.bonus
              ? `1pt掛け・ベル${BONUS[game.bonus].payout}pt / 累計 ${game.bonusPaid} / ${BONUS[game.bonus].limit}pt`
              : game.replay
                ? "REPLAY · 次は賭けなし"
                : "3pt BET · 5 LINES"}
          </span>
        </div>
        <div className="slot-stage">
          <div className={`slot-cabinet${active && game.spinning ? " is-spinning" : ""}`}>
            <div className="slot-marquee" role="img" aria-label="増田の野望" />
            <div className="slot-lines" aria-hidden="true">
              <i />
              <i />
              <i />
              <i />
              <i />
            </div>
            <div className="slot-reels" aria-label="リール 横3本・斜め2本が有効">
              {REELS.map((strip, reel) => (
                <div
                  className="slot-reel"
                  key={reel}
                  role="img"
                  aria-label={`${reelNames[reel]}リール ${game.stops[reel] === -1 ? "回転中" : [-1, 0, 1].map((row) => SYMBOLS[strip[wrap(game.stops[reel] + row)]]).join("・")}`}
                >
                  <div
                    className="slot-strip"
                    ref={(node) => {
                      strips.current[reel] = node
                    }}
                  >
                    {[...strip, ...strip, ...strip, ...strip].map((symbol, index) => (
                      <div className="slot-symbol" key={index}>
                        <span className={`slot-glyph symbol-${symbol}`}>{SYMBOLS[symbol]}</span>
                      </div>
                    ))}
                  </div>
                  {[-1, 0, 1].map(
                    (row) =>
                      wins.some(({ line }) => line[reel] === row) && (
                        <span
                          key={row}
                          className="slot-hit"
                          style={{ top: `${((row + 1) * 100) / 3}%` }}
                          aria-hidden="true"
                        />
                      ),
                  )}
                </div>
              ))}
            </div>
            <div className="slot-status">
              <SlotMeter label="CREDIT" value={game.balance} accessibleLabel={`残高 ${game.balance}ポイント`} />
              <div
                className={`slot-lamp ${game.pending ? "lit" : ""}`}
                role="status"
                aria-label={game.pending ? "野望ランプ点灯 ボーナス当選" : "野望ランプ消灯"}
              >
                野望！
              </div>
              <SlotMeter label="PAYOUT" value={game.lastPayout} />
            </div>
            <button
              className="slot-handle"
              aria-label={`レバー ${wager(game)}pt`}
              disabled={over || !active || game.spinning || settling || auto}
              onClick={start}
            >
              <span aria-hidden="true" />
              <small aria-hidden="true">▼</small>
            </button>
            <div className="slot-stops">
              {reelNames.map((name, reel) => (
                <button
                  className="slot-stop"
                  key={name}
                  aria-label={`${name}リール停止`}
                  disabled={!active || !game.spinning || game.stops[reel] !== -1}
                  onClick={() => stop(reel)}
                >
                  <span />
                </button>
              ))}
            </div>
          </div>
          {over ? (
            <div className="slot-over" role="status">
              <strong>GAME OVER</strong>
              <span>野望は、何度でも。</span>
              <button
                onClick={() => {
                  setGame(initialGame())
                  setAuto(false)
                }}
              >
                1,000ptでやり直す
              </button>
            </div>
          ) : null}
        </div>
        <p className="slot-message" role="status">
          {paused ? "一時停止中" : game.message}
        </p>
        <div className="slot-footer">
          <span>
            {game.spins} G · BONUS {game.bonusCount}
          </span>
          {game.bonus ? (
            <button className="slot-auto" aria-pressed={auto} onClick={() => setAuto((value) => !value)}>
              {auto ? "オートを解除" : "オート消化"}
            </button>
          ) : (
            <span className="slot-bonus-guide">
              BIG 7・7・7
              <br />
              REG 7・7・BAR
            </span>
          )}
          <button onClick={() => setHelp(true)}>遊び方・配列表</button>
        </div>
      </div>
      <SlotHelp open={help} onClose={() => setHelp(false)} />
    </section>
  )
}
