import { vi } from "vitest"

// jsdom has no canvas rendering implementation. Record calls to the browser's drawing API.
export function canvasContext() {
  const ctx = Object.fromEntries(
    [
      "save",
      "restore",
      "translate",
      "scale",
      "rotate",
      "transform",
      "setTransform",
      "beginPath",
      "closePath",
      "moveTo",
      "lineTo",
      "quadraticCurveTo",
      "bezierCurveTo",
      "roundRect",
      "rect",
      "clip",
      "fill",
      "stroke",
      "fillRect",
      "clearRect",
      "drawImage",
      "arc",
      "ellipse",
      "putImageData",
    ].map((name) => [name, vi.fn()]),
  )
  ctx.fillText = vi.fn()
  ctx.measureText = (label) => ({ width: String(label).length * 8 })
  ctx.createLinearGradient = vi.fn(() => ({ addColorStop: vi.fn() }))
  ctx.createRadialGradient = ctx.createLinearGradient
  ctx.getTransform = () => ({ a: 1 })
  ctx.getImageData = vi.fn(() => ({
    width: 112,
    height: 148,
    data: new Uint8ClampedArray(112 * 148 * 4).fill(160),
  }))
  return ctx
}

export function mockPath2D() {
  vi.stubGlobal(
    "Path2D",
    class Path2D {
      constructor(path) {
        this.path = path
      }
    },
  )
}
