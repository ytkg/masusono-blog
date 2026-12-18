// Soft lighting for the opening artwork, in its original 1254 × 415 coordinates.
// Feather the forehead, nose, cheeks and chin without covering eyes, brows or lips.
const areas = [
  [1033, 46, 31, 22],
  [1039, 57, 15, 14],
  [1006, 93, 25, 16],
  [994, 112, 15, 23],
  [1003, 130, 12, 15],
  [1059, 101, 11, 18],
  [1038, 89, 10, 14],
  [1045, 96, 6, 7],
  [1026, 142, 22, 11],
]

export function lightOpening(ctx) {
  const left = 970,
    top = 16
  let frame
  try {
    frame = ctx.getImageData(left, top, 112, 148)
  } catch (error) {
    // Cross-origin development assets may be drawable but not readable.
    if (error.name === "SecurityError") return
    throw error
  }
  const { width, height, data } = frame
  const source = data.slice()
  // Average nearby colours of similar brightness only. This runs once on load,
  // including on browsers without canvas filters.
  for (let y = 6; y < height - 6; y++) {
    for (let x = 6; x < width - 6; x++) {
      let amount = 0
      for (const [cx, cy, rx, ry] of areas) {
        const distance = ((x + left - cx) / rx) ** 2 + ((y + top - cy) / ry) ** 2
        amount = Math.max(amount, 1 - distance)
      }
      if (!amount) continue
      const i = (y * width + x) * 4
      const range = source[i + 1] > 185 ? 56 : 33
      let red = 0,
        green = 0,
        blue = 0,
        total = 0
      for (let dy = -6; dy <= 6; dy++) {
        for (let dx = -6; dx <= 6; dx++) {
          const j = i + (dy * width + dx) * 4
          const delta = (source[j + 1] - source[i + 1]) / range
          const weight = Math.max(0, 1 - (dx * dx + dy * dy) / 45) / (1 + delta ** 4)
          red += source[j] * weight
          green += source[j + 1] * weight
          blue += source[j + 2] * weight
          total += weight
        }
      }
      const opacity = Math.min(0.89, amount * 1.45)
      const light = (red + 2 * green + blue) / (4 * total)
      for (const [channel, value] of [red, green, blue].entries()) {
        const lit = (0.85 * value) / total + 0.15 * light + 9
        data[i + channel] += (lit - source[i + channel]) * opacity
      }
    }
  }
  ctx.putImageData(frame, left, top)
}
