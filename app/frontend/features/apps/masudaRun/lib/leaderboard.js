import { getApiErrorDisplayMessage } from "@/shared/lib/fetchJson"
import { text, lime, ink } from "./screenGraphics"
import { rowHeight } from "./screenLayout"

const messages = {
  upstream_timeout: "ランキング取得がタイムアウトしました。少し待ってから再度お試しください。",
  upstream_rate_limited: "ランキングへのアクセスが集中しています。少し待ってから再度お試しください。",
  upstream_connection_error: "ランキング取得に失敗しました。少し待ってから再度お試しください。",
}

export function leaderboard(rankings, isLoading, hasError, error) {
  const rows = (rankings ?? []).slice(0, 10).map((r) => ({ ...r, score: Math.floor(r.score).toLocaleString("ja-JP") }))
  const message = hasError
    ? getApiErrorDisplayMessage(error, "ランキングの取得に失敗しました。", messages)
    : rows.length
      ? ""
      : isLoading
        ? "読み込み中..."
        : "まだランキングがありません。"
  return { rows, message, hasError }
}

export function tableTop(model) {
  return model.message ? 80 : 36
}

function fit(ctx, name, width) {
  if (ctx.measureText(name).width <= width) return name
  const chars = Array.from(name)
  while (chars.length && ctx.measureText(chars.join("") + "…").width > width) chars.pop()
  return chars.join("") + "…"
}

export function drawLeaderboard(ctx, area, model, scroll) {
  const { width: w, height: h } = area
  const row = rowHeight(area),
    top = tableTop(model)
  ctx.save()
  ctx.translate(area.left, area.top)
  ctx.beginPath()
  ctx.rect(0, 0, w, h)
  ctx.clip()
  ctx.fillStyle = lime
  ctx.save()
  ctx.transform(1, 0, -0.3, 1, 7, 3)
  ctx.fillRect(0, 0, 4, 18)
  ctx.fillRect(7, 0, 4, 18)
  ctx.restore()
  text(ctx, "ランキング", 21, 12, 18, "white", "left")
  text(ctx, "TOP 10", w, 12, 14, lime, "right", true)
  if (model.message) {
    let line = "",
      y = 48
    ctx.font = "14px Arial, sans-serif"
    for (const ch of model.message) {
      if (ctx.measureText(line + ch).width > w) {
        text(ctx, line, 0, y, 14, "#c0cfe1", "left", false, 400)
        line = ""
        y += 21
      }
      line += ch
    }
    text(ctx, line, 0, y, 14, "#c0cfe1", "left", false, 400)
  }
  if (model.rows.length) {
    const rank = w < 340 ? 17 : Math.max(22, w * 0.05),
      name = rank * 2 + 4,
      score = w - Math.max(96, w * 0.3)
    ctx.fillStyle = "#10294b"
    ctx.fillRect(0, top, w, 32)
    for (const [label, x, align] of [
      ["順位", rank, "center"],
      ["ユーザー", name, "left"],
      ["スコア", score, "right"],
      ["日付", w - 6, "right"],
    ]) {
      text(ctx, label, x, top + 16, 12, "#bfd1e6", align)
    }
    ctx.beginPath()
    ctx.rect(0, top + 32, w, h)
    ctx.clip()
    model.rows.forEach((item, i) => {
      const y = top + 32 + (i + 0.5) * row - scroll
      if (y + row / 2 < top + 32 || y - row / 2 > h) return
      const medal = ["#ffdb70", "#c0cfe6", "#e7a277"][item.rank - 1]
      if (medal) {
        ctx.save()
        ctx.translate(rank, y)
        ctx.transform(1, 0, -0.17, 1, 0, 0)
        ctx.fillStyle = medal
        ctx.beginPath()
        ctx.roundRect(-12, -11, 24, 22, 4)
        ctx.fill()
        ctx.restore()
      }
      text(ctx, item.rank, rank, y, 15, medal ? ink : "#d9e4f4", "center", true)
      text(ctx, item.score, score, y, 17, "white", "right", true)
      const available = score - ctx.measureText(item.score).width - name - 8
      ctx.font = "14px Arial, sans-serif"
      text(ctx, fit(ctx, item.name, available), name, y, 14, "white", "left", false, 400)
      text(ctx, item.rankedAt, w - 6, y, 12, "#b1c7e0", "right", false, 400)
      ctx.fillStyle = "#ffffff22"
      ctx.fillRect(0, y + row / 2 - 1, w, 1)
    })
  }
  ctx.restore()
}
