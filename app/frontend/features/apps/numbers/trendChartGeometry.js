export const CHART_WIDTH = 360
export const CHART_HEIGHT = 220
const CHART_PADDING = Object.freeze({ top: 18, right: 2, bottom: 36, left: 2 })
const TOTAL_CHARS_SERIES_KEY = "totalChars"
const TOTAL_CHARS_SCALE = 300

export function chartBounds() {
  return {
    left: CHART_PADDING.left,
    right: CHART_WIDTH - CHART_PADDING.right,
    top: CHART_PADDING.top,
    bottom: CHART_HEIGHT - CHART_PADDING.bottom,
  }
}

export function chartPointX(index, pointCount) {
  const bounds = chartBounds()
  return bounds.left + ((bounds.right - bounds.left) * index) / Math.max(pointCount - 1, 1)
}

export function chartPointIndex(clientX, rectangle, pointCount) {
  const bounds = chartBounds()
  const x = ((clientX - rectangle.left) / rectangle.width) * CHART_WIDTH
  const ratio = Math.max(0, Math.min(1, (x - bounds.left) / (bounds.right - bounds.left)))
  return Math.round(ratio * (pointCount - 1))
}

export function chartPointY(point, seriesKey, maxChartValue) {
  const value = scaledSeriesValue(point, seriesKey)
  if (!Number.isFinite(value) || maxChartValue <= 0) return null

  const bounds = chartBounds()
  const usableHeight = bounds.bottom - bounds.top
  return bounds.bottom - usableHeight * (value / maxChartValue)
}

export function normalizePoints(points, seriesKey, maxChartValue) {
  return points.flatMap((point, index) => {
    const y = chartPointY(point, seriesKey, maxChartValue)
    return y === null ? [] : [{ x: chartPointX(index, points.length), y }]
  })
}

export function maxChartValue(points, series) {
  let maximum = 0
  for (const { key } of series) {
    for (const point of points) {
      const value = scaledSeriesValue(point, key)
      if (Number.isFinite(value)) maximum = Math.max(maximum, value)
    }
  }
  return maximum
}

function scaledSeriesValue(point, seriesKey) {
  const value = point[seriesKey]
  if (!Number.isFinite(value)) return value

  if (seriesKey === TOTAL_CHARS_SERIES_KEY) return value / TOTAL_CHARS_SCALE

  return value
}
