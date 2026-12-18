export const lime = "#caff16"
export const ink = "#041531"

export function gradient(ctx, x, y, x2, y2, colors) {
  const fill = ctx.createLinearGradient(x, y, x2, y2)
  for (const [offset, color] of colors) fill.addColorStop(offset, color)
  return fill
}

export function text(ctx, label, x, y, size, color = "white", align = "center", numeric = false, weight = 700) {
  ctx.font = `${numeric ? "italic " : ""}${weight} ${size}px Arial, sans-serif`
  ctx.textAlign = align
  ctx.textBaseline = "middle"
  ctx.fillStyle = color
  ctx.fillText(label, x, y)
}

export function background(ctx, w, h) {
  ctx.fillStyle = gradient(ctx, 0, 0, w * 0.42, h, [
    [0, "#08396e"],
    [0.59, "#041735"],
    [1, "#010b20"],
  ])
  ctx.fillRect(0, 0, w, h)
  ctx.strokeStyle = "#85bcff18"
  ctx.beginPath()
  for (let i = 0; i < 24; i++) {
    ctx.moveTo(i * 9 - 60, h)
    ctx.lineTo(i * 9 + 50, h - 160)
  }
  ctx.stroke()
}

function trophy(ctx, x, y) {
  ctx.save()
  ctx.translate(x - 10, y - 10)
  ctx.scale(0.83, 0.83)
  ctx.fillStyle = lime
  ctx.fill(
    new Path2D(
      "M6 2h12v2h4v4c0 3-2 5-6 5a6 6 0 0 1-3 2v4h4v2H7v-2h4v-4a6 6 0 0 1-3-2c-4 0-6-2-6-5V4h4zm0 4H4v2q0 2 3 3zm12 0-1 5q3-1 3-3V6z",
    ),
  )
  ctx.restore()
}

function counter(ctx, x, y, value, best, room) {
  ctx.save()
  ctx.translate(x, y)
  const digits = String(value).padStart(5, "0")
  const width = (best ? 104 : 76) + digits.length * 14
  const scale = Math.min(1, room / width)
  ctx.scale(scale, scale)
  if (best) trophy(ctx, 12 - width / 2, 0)
  else text(ctx, "⚑", 12 - width / 2, 0, 19, lime)
  text(ctx, best ? "ハイスコア" : "スコア", 26 - width / 2, 0, 13, "white", "left")
  text(ctx, digits, width / 2 - 3, 0, 24, best ? lime : "white", "right", true, 900)
  ctx.restore()
}

export function drawScores(ctx, layout, score, high) {
  const { scores: r, wide, landscape } = layout
  const room = wide ? r.width : Math.min(185, r.width / 2)
  const middle = r.top + r.height / 2
  const x = wide ? r.width / 2 : landscape ? r.width / 4 : room / 2
  counter(ctx, r.left + x, middle - (wide ? 18 : 0), score, false, wide ? room : room * 0.88)
  counter(ctx, r.left + r.width - x, middle + (wide ? 18 : 0), Math.max(high, score), true, room)
}

export function drawBest(ctx, layout, high) {
  const { best, compact, width } = layout
  counter(ctx, best.x, best.y, high, true, compact ? width * 0.28 : 190)
}

export function drawButton(ctx, area, label, disabled = false) {
  const { left, top, width: w, height: h } = area
  ctx.save()
  ctx.translate(left, top)
  ctx.beginPath()
  ctx.roundRect(0, 0, w, h, 11)
  ctx.fillStyle = disabled ? "#294663" : lime
  ctx.fill()
  ctx.clip()
  if (!disabled && w > 190) {
    for (const side of [0, 1]) {
      ctx.save()
      if (side) {
        ctx.translate(w, h)
        ctx.rotate(Math.PI)
      }
      ctx.transform(1, 0, -0.45, 1, h * 0.45, 0)
      ctx.fillStyle = "#75a70055"
      ctx.fillRect(-35, 0, 40, h)
      ctx.fillRect(12, 0, 10, h)
      ctx.fillRect(28, 0, 5, h)
      ctx.restore()
    }
  }
  const color = disabled ? "#b9cde2" : ink
  text(ctx, label, w / 2 - 14, h / 2, 17, color, "center", false, 800)
  ctx.translate(w / 2 + label.length * 8 + 4, h / 2)
  if (label === "ジャンプ") ctx.rotate(-Math.PI / 2)
  ctx.strokeStyle = color
  ctx.lineWidth = 2.3
  ctx.lineCap = "round"
  ctx.lineJoin = "round"
  ctx.stroke(new Path2D(label === "リスタート" ? "M7 -3 A8 8 0 1 1 0 -8 M0 -12L-4 -8L0 -4" : "M-9 0H8M1 -7L8 0L1 7"))
  ctx.restore()
}
