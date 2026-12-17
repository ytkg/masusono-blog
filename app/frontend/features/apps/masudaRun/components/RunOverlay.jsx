import opening from "../assets/opening.jpg"
import "./run.css"

export default function RunOverlay({ active, state, score, newBest }) {
  return (
    <div className="run-overlay" role="status">
      {active && state === "ready" && <img className="run-opening" src={opening} alt="増田RUN 2" />}
      {state === "gameover" && (
        <div className="run-result">
          <strong>GAME OVER</strong>
          <span>
            {newBest ? "自己ベスト更新！" : "スコア"} {score.toLocaleString("ja-JP")} 点
          </span>
        </div>
      )}
    </div>
  )
}
