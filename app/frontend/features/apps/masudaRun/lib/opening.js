import { lightOpening } from "./openingLight"
import { background, drawBest, drawButton, gradient, ink, lime, text } from "./screenGraphics"

export const INTRO_MS = 800

export function prepareOpening(image) {
  const full = document.createElement("canvas")
  full.width = image.naturalWidth
  full.height = image.naturalHeight
  const display = full.getContext("2d")
  display.drawImage(image, 0, 0)
  lightOpening(display)

  function piece(x, y, w, h, fade) {
    const canvas = document.createElement("canvas")
    canvas.width = w
    canvas.height = h
    const ctx = canvas.getContext("2d")
    ctx.drawImage(full, x, y, w, h, 0, 0, w, h)
    ctx.globalCompositeOperation = "destination-in"
    for (const [dx, dy, stops] of fade) {
      ctx.fillStyle = gradient(ctx, 0, 0, dx, dy, stops)
      ctx.fillRect(0, 0, w, h)
    }
    return canvas
  }
  return {
    photo: piece(810, 0, 444, 415, [
      [
        444,
        0,
        [
          [0, "transparent"],
          [0.12, "black"],
          [0.9, "black"],
          [1, "transparent"],
        ],
      ],
    ]),
    logo: piece(0, 98, 814, 217, [
      [
        814,
        0,
        [
          [0, "transparent"],
          [0.04, "black"],
          [0.987, "black"],
          [1, "transparent"],
        ],
      ],
      [
        0,
        217,
        [
          [0, "transparent"],
          [0.15, "black"],
          [0.85, "black"],
          [1, "transparent"],
        ],
      ],
    ]),
    full,
    source: image,
  }
}

export function introOffset(elapsed) {
  return Math.pow(1 - Math.min(1, Math.max(0, elapsed / INTRO_MS)), 3)
}

function streak(ctx, x, y, dx, dy, width) {
  ctx.beginPath()
  ctx.moveTo(x, y)
  ctx.lineTo(x + dx, y + dy)
  ctx.lineTo(x + dx, y + dy + width)
  ctx.fillStyle = lime
  ctx.fill()
}

function drawArt(ctx, layout, art, offset) {
  const { width: w, height: h, portrait, best } = layout
  const slide = offset * w
  if (portrait) {
    const scale = Math.min(w / 840, (h * 0.135) / 156)
    const center = Math.min(h * 0.55, best.y - 209 * scale - 22)
    const photoHeight = Math.min(h * 0.61, w * 1.28)
    const photoWidth = (photoHeight * 444) / 415
    const x = (w - photoWidth) * 0.62
    ctx.drawImage(art.photo, x - slide, 0, photoWidth, photoHeight)
    // Blend the last few pixels to the sharp source without showing a hard moving edge.
    if (photoWidth >= w * 1.2 && slide < 28) {
      ctx.save()
      ctx.globalAlpha = 1 - slide / 28
      ctx.drawImage(art.full, 810, 0, 444, 415, x - slide, 0, photoWidth, photoHeight)
      ctx.restore()
    }
    ctx.fillStyle = gradient(ctx, 0, photoHeight * 0.38, 0, photoHeight, [
      [0, "#05193600"],
      [0.62, "#03163ca8"],
      [1, ink],
    ])
    ctx.fillRect(0, 0, w, photoHeight)
    ctx.fillStyle = gradient(ctx, 0, photoHeight - 1, 0, h, [
      [0, ink],
      [1, "#010b20"],
    ])
    ctx.fillRect(0, photoHeight - 1, w, h - photoHeight + 1)
    streak(ctx, -slide, center - 110 * scale, w * 0.56, -w * 0.17, 4)
    streak(ctx, w * 0.48 + slide, center + 209 * scale, w * 0.6, -w * 0.18, 5)
    ctx.drawImage(art.logo, (w - 836 * scale) / 2 + slide, center - 108 * scale, 814 * scale, 217 * scale)
  } else {
    const scale = Math.min(w / 1254, (h * 0.88) / 415)
    const x = (w - scale * 1254) / 2
    const bottom = 415 * scale
    if (offset > 0) {
      ctx.drawImage(art.photo, x + 810 * scale - slide, 0, 444 * scale, bottom)
      ctx.drawImage(art.logo, x + slide, 98 * scale, 814 * scale, 217 * scale)
    }
    if (offset < 0.016) {
      ctx.save()
      ctx.globalAlpha = 1 - offset / 0.016
      ctx.drawImage(art.full, x, 0, 1254 * scale, bottom)
      ctx.restore()
    }
    if (x > 0) {
      const fade = Math.min(48, scale * 50)
      ctx.fillStyle = gradient(ctx, x, 0, x + fade, 0, [
        [0, ink],
        [1, "#04153100"],
      ])
      ctx.fillRect(0, 0, x + fade, bottom)
      ctx.fillStyle = gradient(ctx, w - x - fade, 0, w - x, 0, [
        [0, "#04153100"],
        [1, ink],
      ])
      ctx.fillRect(w - x - fade, 0, x + fade, bottom)
    }
    ctx.fillStyle = gradient(ctx, 0, bottom * 0.6, 0, Math.min(bottom, layout.start.top + 8), [
      [0, "#04173500"],
      [1, ink],
    ])
    ctx.fillRect(0, 0, w, bottom)
    ctx.fillStyle = gradient(ctx, 0, bottom - 1, 0, h, [
      [0, ink],
      [1, "#010b20"],
    ])
    ctx.fillRect(0, bottom - 1, w, h - bottom + 1)
  }
}

export function drawOpening(ctx, layout, art, high, offset) {
  background(ctx, layout.width, layout.height)
  if (art) drawArt(ctx, layout, art, offset)
  else text(ctx, "増田RUN 2", layout.width / 2, layout.height * 0.35, 36)
  drawBest(ctx, layout, high)
  drawButton(ctx, layout.start, "スタート")
  const x = layout.link.left + 80,
    y = layout.link.top + 24
  ctx.fillStyle = lime
  for (const [index, h] of [10, 17, 13].entries()) ctx.fillRect(x - 57 + index * 6, y + 8 - h, 4.5, h)
  text(ctx, "ランキング", x + 7, y, 15)
  text(ctx, "›", x + 61, y - 1, 24, "#c6d8f5")
}
