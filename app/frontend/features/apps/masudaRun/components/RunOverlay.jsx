import portrait from "../assets/masuda_run.webp"
import "./run.css"

function Opening() {
  return (
    <div className="run-opening" aria-hidden="true">
      <img className="run-portrait" src={portrait} alt="" />
      <svg className="run-logo" viewBox="0 0 900 300">
        <g transform="translate(231 79) rotate(-5) skewX(-13) scale(.91)" strokeLinejoin="round">
          <path fill="#fff" d="M-68 5H8V16h-56ZM-92 38H9v17h-72ZM-54 75H8v12h-45Z" />
          <path fill="#ff6546" d="M-57 113H437l-55 13H40Z" />
          <path fill="#ffda33" d="M-24 132H325l-63 8H30Z" />
          <g stroke="#12375b" strokeWidth="15" paintOrder="stroke" style={{ filter: "drop-shadow(1px 7px #12375b)" }}>
            <text x="0" y="90" fontWeight="700" fontSize="105" fill="white" letterSpacing="-4">
              増田
            </text>
            <path
              fill="#ffdc39"
              fillRule="evenodd"
              d="M215 12h44q31 0 31 29 0 18-16 25l20 30h-30l-16-26h-7v26h-26Zm26 21v16h15q9 0 9-8t-9-8Z
                 M300 12h26v50q0 13 12 13t12-13V12h26v50q0 36-38 36t-38-36Z
                 M388 12h25l27 41V12h25v84h-25l-27-40v40h-25Z"
            />
            <path
              fill="#ff6846"
              strokeWidth="19"
              d="M482 19Q495-8 531-8Q575-8 575 25Q575 44 551 60L532 72H575V99H482V76L526 43Q543 32 543 26Q543 17 531 17Q518 17 509 33Z"
            />
          </g>
        </g>
        <g transform="translate(475 230)">
          <rect x="-210" y="-26" width="420" height="52" rx="26" fill="#12375b" />
          <path d="m-184-11 17 11-17 11Zm16 0 17 11-17 11Z" fill="#ffdc39" />
          <text x="21" y="10" textAnchor="middle" fontSize="29" fontWeight="700" fill="white">
            タップ / スペースで開始
          </text>
        </g>
      </svg>
    </div>
  )
}

export default function RunOverlay({ active, state, score, newBest }) {
  return (
    <div className="run-overlay" role="status">
      {active && state === "ready" && <Opening />}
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
