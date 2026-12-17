import { CFG, CHAR_H, CHAR_W } from "./constants"

export const drawGround = (ctx, y, width, distance) => {
  const sand = ctx.createLinearGradient(0, y, 0, CFG.BASE_H)
  sand.addColorStop(0, "#ffedb7")
  sand.addColorStop(0.45, "#f6d587")
  sand.addColorStop(1, "#e9b365")
  ctx.fillStyle = sand
  ctx.fillRect(0, y, width, CFG.BASE_H - y)
  ctx.fillStyle = "#fff5d5"
  ctx.fillRect(0, y, width, 3)

  for (let x = -(distance % 240); x < width; x += 240) {
    ctx.fillStyle = "#dbac63"
    ctx.fillRect(x + 24, y + 16, 6, 3)
    ctx.fillRect(x + 32, y + 13, 3, 2)
    ctx.fillRect(x + 113, y + 36, 4, 3)
    ctx.fillRect(x + 207, y + 23, 8, 3)
    ctx.fillRect(x + 219, y + 19, 3, 2)
    ctx.fillStyle = "#ffe5a3"
    ctx.beginPath()
    ctx.moveTo(x + 4, y + 44)
    ctx.quadraticCurveTo(x + 40, y + 33, x + 96, y + 42)
    ctx.quadraticCurveTo(x + 38, y + 39, x + 4, y + 44)
    ctx.moveTo(x + 131, y + 27)
    ctx.quadraticCurveTo(x + 150, y + 17, x + 201, y + 28)
    ctx.fill()
  }
}

// Keep the full rotation visible near the ceiling. Collision checks still use player.y.
function playerTop(player) {
  const top = player.y + player.h - CHAR_H
  return Math.round(top < 18 ? 18 * Math.exp((top - 18) / 18) : top)
}

export const drawRunnerEffects = (ctx, { player, groundY }, distance, reducedMotion) => {
  const x = player.x + player.w / 2
  const feet = player.y + player.h
  const lift = Math.min(1, Math.max(0, (groundY - feet) / CHAR_H))
  ctx.save()
  ctx.fillStyle = "#743e27"
  ctx.globalAlpha = 0.32 - lift * 0.2
  ctx.beginPath()
  ctx.ellipse(x, groundY + 2, 28 - lift * 14, 4, 0, 0, Math.PI * 2)
  ctx.fill()

  if (!reducedMotion && player.onGround) {
    ctx.fillStyle = "#fff6d2"
    for (let i = 0; i < 3; i++) {
      const age = ((distance + i * 32) % 96) / 96
      ctx.globalAlpha = 1 - age
      ctx.beginPath()
      ctx.arc(x - 6 - age * 68, groundY - age * (10 + i * 6), 3 + age * 7, 0, Math.PI * 2)
      ctx.fill()
    }
  } else if (!reducedMotion && player.spin > 0) {
    const turn = 1 - player.spin / CFG.SPIN_MS
    ctx.translate(x, playerTop(player) + CHAR_H / 2)
    ctx.rotate(turn * Math.PI * 2)
    ctx.globalAlpha = Math.sin(turn * Math.PI)
    ctx.lineCap = "round"
    ctx.lineWidth = 5
    for (const angle of [0, Math.PI]) {
      ctx.strokeStyle = angle ? "#ffba25" : "#fff"
      ctx.beginPath()
      ctx.arc(0, 0, CHAR_H / 2, angle, angle + 1.5)
      ctx.stroke()
    }
  }
  ctx.restore()
}

export const drawObstacles = (ctx, obstacles, imgs) => {
  ctx.fillStyle = "#000"
  for (const o of obstacles) {
    const img = o.kind === "tall" ? imgs.tall : imgs.short
    if (img) {
      const ratio = img.width / img.height
      const drawH = o.h * CFG.OBS_IMG_SCALE
      const drawW = Math.max(o.w, drawH * ratio)
      const drawX = o.x + (o.w - drawW) / 2
      const drawY = o.y - (drawH - o.h)
      ctx.drawImage(img, drawX, drawY, drawW, drawH)
    } else {
      ctx.fillRect(o.x, o.y, o.w, o.h)
    }
  }
}

// Source bounds and torso centers in the 960px running strip. Keep the torso still across strides.
const STRIDES = [
  { left: 0, right: 262, center: 149 },
  { left: 262, right: 452, center: 367 },
  { left: 466, right: 739, center: 605 },
  { left: 751, right: 926, center: 844 },
]

export const drawPlayer = (ctx, p, { player, jump, tuck }, time) => {
  const x = Math.round(p.x - (CHAR_W - p.w) / 2)
  const y = playerTop(p)
  const cx = x + CHAR_W / 2
  if (p.spin > 0 && (tuck || jump)) {
    const progress = 1 - p.spin / CFG.SPIN_MS
    const h = tuck ? Math.round(CHAR_H * 0.68) : CHAR_H
    const w = tuck ? Math.round((h * tuck.width) / tuck.height) : CHAR_W
    ctx.save()
    ctx.translate(cx, y + CHAR_H / 2)
    ctx.rotate(progress * Math.PI * 2)
    ctx.drawImage(tuck || jump, -w / 2, -h / 2, w, h)
    ctx.restore()
  } else if (!p.onGround && jump) {
    ctx.drawImage(jump, x, y, CHAR_W, CHAR_H)
  } else if (player) {
    const { left, right, center } = STRIDES[Math.floor(time / 100) % STRIDES.length]
    const scale = CHAR_H / 411
    ctx.drawImage(player, left, 8, right - left, 411, cx - (center - left) * scale, y, (right - left) * scale, CHAR_H)
  } else {
    ctx.fillStyle = "#000"
    ctx.fillRect(x, y, CHAR_W, CHAR_H)
  }
}
