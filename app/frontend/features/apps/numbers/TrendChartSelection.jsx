import { chartPointY } from "./trendChartData"

export default function TrendChartSelection({
  trend,
  selectedPoint,
  selectedX,
  bounds,
  chartMaxValue,
  seriesColors,
  theme,
}) {
  if (!selectedPoint) return null

  return (
    <g aria-hidden="true" pointerEvents="none">
      <line
        data-testid="trend-selected-date"
        x1={selectedX}
        y1={bounds.top}
        x2={selectedX}
        y2={bounds.bottom}
        stroke={theme.palette.text.secondary}
        strokeDasharray="3 3"
      />
      {trend.series.map((series, index) => {
        const y = chartPointY(selectedPoint, series.key, chartMaxValue)
        if (y === null) return null

        return (
          <circle
            key={series.key}
            cx={selectedX}
            cy={y}
            r="3"
            fill={seriesColors[index % seriesColors.length]}
            stroke={theme.palette.background.paper}
            strokeWidth="1"
          />
        )
      })}
    </g>
  )
}
