import { CFG, CHAR_H, CHAR_W } from "./constants"

// Crossfade the open water at both ends once, before scrolling the repeating strips.
export function prepareCoast(image) {
  const tile = document.createElement("canvas")
  const overlap = Math.round(image.width * 0.08)
  tile.width = image.width - overlap
  tile.height = image.height
  const ctx = tile.getContext("2d")
  if (!ctx) return image
  ctx.drawImage(image, 0, 0)
  const fade = ctx.createLinearGradient(0, 0, overlap, 0)
  fade.addColorStop(0, "transparent")
  fade.addColorStop(1, "black")
  ctx.globalCompositeOperation = "destination-in"
  ctx.fillStyle = fade
  ctx.fillRect(0, 0, tile.width, tile.height)
  ctx.globalCompositeOperation = "destination-over"
  ctx.drawImage(image, -tile.width, 0)
  return tile
}

// The three strips of coast.jpg meet below the islands and just beyond the foam.
// Scroll them independently, wrapping the same view at either edge.
export function drawCoast(ctx, image, distance) {
  const { BASE_W: width, BASE_H: height } = CFG
  if (!image) {
    ctx.fillStyle = "#bfe9f5"
    ctx.fillRect(0, 0, width, height)
    return
  }

  function strip(top, bottom, y, h, speed) {
    const offset = (distance * speed) % width
    const sy = image.height * top
    const sh = image.height * (bottom - top)
    ctx.drawImage(image, 0, sy, image.width, sh, -offset, y, width, h)
    if (offset > 0) ctx.drawImage(image, 0, sy, image.width, sh, width - offset, y, width, h)
  }

  strip(0, 0.59, 0, 150, 0.05)
  strip(0.59, 0.82, 150, 80, 0.2)
  strip(0.82, 1, 230, height - 230, 1)
}

export function drawGulls(ctx, time) {
  const x = CFG.BASE_W + 70 - ((time * 0.056 + 330) % (CFG.BASE_W + 140))
  ctx.save()
  ctx.fillStyle = "#09355c"
  for (const [dx, dy, scale] of [
    [0, 0, 1],
    [38, -14, 0.72],
    [55, 12, 0.56],
  ]) {
    const phase = time / 310 + dx
    const y = 58 + dy + 6 * Math.sin(phase * 0.4)
    const tip = 6 * Math.sin(phase)
    ctx.save()
    ctx.translate(x + dx, y)
    ctx.scale(scale, scale)
    ctx.beginPath()
    ctx.moveTo(-16, tip)
    ctx.quadraticCurveTo(-7, -4, 0, 2)
    ctx.quadraticCurveTo(7, -4, 16, tip)
    ctx.quadraticCurveTo(7, -1, 0, 6)
    ctx.quadraticCurveTo(-7, -1, -16, tip)
    ctx.fill()
    ctx.restore()
  }
  ctx.restore()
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
