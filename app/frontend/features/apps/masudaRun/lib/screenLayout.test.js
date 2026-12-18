import { expect, it } from "vitest"
import { screenLayout } from "./screenLayout"
import { introOffset, INTRO_MS } from "./opening"

it.each([
  [320, 568, 288, 96],
  [390, 844, 357, 119],
  [852, 393, 810, 270],
  [844, 260, 573, 191],
  [568, 320, 536, 179],
  [667, 375, 635, 212],
  [932, 430, 900, 300],
  [768, 1024, 735, 245],
  [1280, 800, 1248, 416],
  [1366, 768, 1254, 418],
  [1440, 900, 1407, 469],
  [1920, 1080, 1887, 629],
  [1536, 730, 1140, 380],
])("%i × %i で全画面化前のコース寸法を維持する", (width, height, w, h) => {
  const header = width > height && height <= 700 ? 53 : 69
  const { course, action } = screenLayout(width, height - header, undefined, height)
  expect(course.width).toBe(w)
  expect(course.height).toBe(h)
  expect(action.top + action.height).toBeLessThanOrEqual(height - header)
  expect(action.left >= course.left + w || action.top >= course.top + h).toBe(true)
})

it("オープニングは左右から減速し、終了後は移動しない", () => {
  expect(introOffset(0)).toBe(1)
  expect(introOffset(INTRO_MS / 2)).toBe(0.125)
  expect(introOffset(INTRO_MS)).toBe(0)
  expect(introOffset(INTRO_MS * 2)).toBe(0)
})
