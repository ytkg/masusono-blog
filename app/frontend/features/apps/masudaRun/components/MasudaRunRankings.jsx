import { tableTop } from "../lib/leaderboard"
import { rowHeight } from "../lib/screenLayout"

export default function MasudaRunRankings({ area, model, onScroll, scrollRef }) {
  return (
    <section className="run-board" style={area}>
      <h3>ランキング</h3>
      {model.message && (
        <div className="run-sr" role={model.hasError ? "alert" : "status"}>
          {model.message}
        </div>
      )}
      {model.rows.length > 0 && (
        <div
          ref={scrollRef}
          className="run-scroll"
          style={{ top: tableTop(model) }}
          onScroll={onScroll}
          tabIndex={0}
          role="region"
          aria-label="増田RUN 2ランキング（スクロールできます）"
        >
          <table aria-label="増田RUN 2ランキング">
            <thead>
              <tr>
                {["順位", "ユーザー", "スコア", "日付"].map((label) => (
                  <th scope="col" key={label}>
                    {label}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {model.rows.map((r) => (
                <tr key={`${r.rank}-${r.userId}-${r.score}`} style={{ height: rowHeight(area) }}>
                  <th scope="row">{r.rank}</th>
                  <td>{r.name}</td>
                  <td>{r.score}</td>
                  <td>{r.rankedAt}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  )
}
