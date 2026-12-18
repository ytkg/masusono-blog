import { render, screen } from "@testing-library/react"
import { describe, expect, it } from "vitest"
import MasudaRunRankings from "./MasudaRunRankings"
import { leaderboard } from "../lib/leaderboard"

describe("MasudaRunRankings", () => {
  it("読み込み中と空状態を切り替える", () => {
    const { rerender } = render(<MasudaRunRankings area={{ height: 500 }} model={leaderboard([], true, false, null)} />)

    expect(screen.getByText("読み込み中...")).toBeInTheDocument()

    rerender(<MasudaRunRankings area={{ height: 500 }} model={leaderboard([], false, false, null)} />)

    expect(screen.getByText("まだランキングがありません。")).toBeInTheDocument()
  })

  it("エラーとランキング表を描画する", () => {
    const rankings = Array.from({ length: 11 }, (_, index) => ({
      rank: index + 1,
      userId: `u${index + 1}`,
      name: `User ${index + 1}`,
      score: 1000 + index,
      rankedAt: `2026/03/${String(index + 1).padStart(2, "0")}`,
    }))

    const { rerender } = render(
      <MasudaRunRankings
        area={{ height: 500 }}
        model={leaderboard([], false, true, {
          code: "upstream_rate_limited",
          message: "Upstream service is temporarily rate limited.",
        })}
      />,
    )
    expect(
      screen.getByText("ランキングへのアクセスが集中しています。少し待ってから再度お試しください。"),
    ).toBeInTheDocument()

    rerender(<MasudaRunRankings area={{ height: 500 }} model={leaderboard(rankings, false, false, null)} />)

    expect(screen.getByRole("table", { name: "増田RUN 2ランキング" })).toBeInTheDocument()
    expect(screen.getByRole("region", { name: "増田RUN 2ランキング（スクロールできます）" })).toHaveAttribute(
      "tabindex",
      "0",
    )
    expect(screen.getAllByRole("rowheader")).toHaveLength(10)
    expect(screen.getAllByRole("columnheader")).toHaveLength(4)
    expect(screen.getByText("1,000")).toBeInTheDocument()
    expect(screen.getByText("User 10")).toBeInTheDocument()
    expect(screen.queryByText("User 11")).not.toBeInTheDocument()
  })
})
