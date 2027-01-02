import { expect, it } from "vitest"
import { canvasContext } from "@/test/canvasContext"
import { drawLeaderboard, leaderboard, tableTop } from "./leaderboard"

it("先頭10件のみスコアを整数の桁区切りにして表示する", () => {
  const rankings = Array.from({ length: 11 }, (_, index) => ({ rank: index + 1, score: 1234.9 }))
  const model = leaderboard(rankings, false, false)
  expect(model.rows).toHaveLength(10)
  expect(model.rows[0]).toEqual({ rank: 1, score: "1,234" })
  expect(model.message).toBe("")
  expect(tableTop(model)).toBe(36)
})

it.each([
  [true, "読み込み中..."],
  [false, "まだランキングがありません。"],
])("行がない場合は読み込みの状態に応じた案内を描画する", (loading, message) => {
  const model = leaderboard(null, loading, false)
  expect(model.message).toBe(message)
  expect(tableTop(model)).toBe(80)
  const ctx = canvasContext()
  drawLeaderboard(ctx, { left: 0, top: 0, width: 320, height: 240 }, model, 0)
  expect(ctx.fillText.mock.calls.map(([label]) => label)).toContain(message)
})

it("横幅が狭いランキングでは長いエラーを折り返し、行をスクロールし、名前を省略する", () => {
  const rows = [
    { rank: 1, name: "abcdefghijklmnopqrstuvwxyz", score: 100, rankedAt: "1/1" },
    { rank: 2, name: "短い", score: 90, rankedAt: "1/2" },
    { rank: 4, name: "その他", score: 80, rankedAt: "1/3" },
    { rank: 5, name: "見えない行", score: 70, rankedAt: "1/4" },
  ]
  const ctx = canvasContext()
  const area = { left: 0, top: 0, width: 280, height: 200 }
  const model = leaderboard(rows, false, true, new Error("offline"))
  expect(model.hasError).toBe(true)
  drawLeaderboard(ctx, area, { ...model, message: "ランキングへのアクセスが集中しています。".repeat(4) }, 0)
  let labels = ctx.fillText.mock.calls.map(([label]) => label)
  expect(labels).toContain("TOP 10")
  expect(labels.some((label) => typeof label === "string" && label.endsWith("…"))).toBe(true)
  expect(labels).toContain("短い")
  expect(labels).not.toContain("見えない行")
  expect(labels.filter((label) => typeof label === "string" && label.includes("アクセス")).length).toBeGreaterThan(1)

  ctx.fillText.mockClear()
  drawLeaderboard(ctx, { ...area, width: 600 }, leaderboard(rows, false, false), 150)
  labels = ctx.fillText.mock.calls.map(([label]) => label)
  expect(labels).not.toContain(1)
  expect(labels).toContain("見えない行")
})
