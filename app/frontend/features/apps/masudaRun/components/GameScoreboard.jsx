export default function GameScoreboard({ score, high }) {
  return (
    <div className="run-sr">
      <span>
        スコア <strong>{String(score).padStart(5, "0")}</strong>
      </span>
      <span>
        ハイスコア <strong>{String(Math.max(score, high)).padStart(5, "0")}</strong>
      </span>
    </div>
  )
}
