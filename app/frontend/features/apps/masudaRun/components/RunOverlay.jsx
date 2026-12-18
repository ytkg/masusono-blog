export default function RunOverlay({ state, score, newBest }) {
  return (
    <div className="run-sr" role="status">
      {state === "gameover" && (
        <>
          <strong>GAME OVER</strong>
          <span>
            {newBest ? "自己ベスト更新！" : "スコア"} {score.toLocaleString("ja-JP")} 点
          </span>
        </>
      )}
    </div>
  )
}
