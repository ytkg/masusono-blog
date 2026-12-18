import { CFG } from "./constants"

const box = (left, top, width, height) => ({ left, top, width, height })

// The display fills the dialog. Only the inset course uses the 900 × 300 game coordinates.
export function screenLayout(width, height, { left = 16, right = 16, bottom = 0 } = {}, viewportHeight = height + 69) {
  const landscape = width > viewportHeight && viewportHeight <= 700
  const wide = landscape && width >= viewportHeight * 2.5
  const inner = width - left - right
  const space = height - Math.max(landscape ? 8 : 16, bottom)
  const side = wide ? Math.min(240, Math.max(160, inner * 0.23)) : Math.max(148, inner * 0.38)
  const courseWidth = Math.round(wide ? inner - side - 8 : inner)
  const top = landscape ? 8 : width >= 600 ? 57 : 54
  // Retain the previous 12px gaps, 50px action and 134px minimum leaderboard on desktop.
  const available = space - top - (landscape ? (wide ? 0 : 54) : 208)
  const ratio = CFG.BASE_W / CFG.BASE_H
  const h = Math.max(1, Math.min(Math.round(courseWidth / ratio), Math.round(available)))
  const w = Math.min(courseWidth, Math.floor(h * ratio))
  const course = box(left + (courseWidth - w) / 2, wide ? top + (available - h) / 2 : top, w, h)
  const action = landscape
    ? box(width - right - side, wide ? space - 46 : top + h + 8, side, 46)
    : box(left, top + h + 12, inner, 50)
  const scores = wide
    ? box(action.left, top, side, action.top - top - 8)
    : landscape
      ? box(left, action.top, inner - side - 8, 46)
      : box(left, 16, inner, top - 28)
  const below = action.top + action.height + 20
  const portrait = height > width * 1.12
  const compact = height < 500 && width > 530
  const startWidth = compact ? inner * 0.36 : Math.min(480, inner * 0.95)
  const startHeight = compact ? 50 : Math.min(60, Math.max(44, space * 0.08))
  const startY = compact ? space - 60 : Math.min(space - 60 - startHeight, height * (portrait ? 0.775 : 0.735))
  const start = box(left + (inner - startWidth) / 2, startY, startWidth, startHeight)
  const link = box(
    compact ? width - right - inner * 0.16 - 80 : left + inner / 2 - 80,
    compact ? startY : (space + startY + startHeight - 48) / 2,
    160,
    48,
  )
  return {
    width,
    height,
    landscape,
    wide,
    portrait,
    compact,
    course,
    action,
    scores,
    start,
    link,
    best: { x: left + inner * (compact ? 0.16 : 0.5), y: compact ? startY + 25 : startY - Math.min(52, space * 0.07) },
    inline: box(left, below, inner, space - below),
    board: box(left, 16, inner, space - 72),
    back: box(left + inner / 2 - 100, space - 48, 200, 48),
  }
}

export function rowHeight(area) {
  return Math.max(42, Math.min(48, Math.floor((area.height - 68) / 10)))
}
