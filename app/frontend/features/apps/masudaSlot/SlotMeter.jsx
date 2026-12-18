// Seven segments, clockwise from the top, then the middle bar.
const digits = ["abcdef", "bc", "abdeg", "abcdg", "bcfg", "acdfg", "acdefg", "abc", "abcdefg", "abcdfg"]
const segments = {
  a: "M1 0H11L9 2H3Z",
  b: "M12 1V9L11 10L10 9V3Z",
  c: "M12 11V19L10 17V11L11 10Z",
  d: "M1 20L3 18H9L11 20Z",
  e: "M0 11L1 10L2 11V17L0 19Z",
  f: "M0 1L2 3V9L1 10L0 9Z",
  g: "M2 10L3 9H9L10 10L9 11H3Z",
}

export default function SlotMeter({ label, value, accessibleLabel }) {
  const display = String(value).padStart(4, " ")
  return (
    <div className="slot-meter">
      <span>{label}</span>
      <strong aria-label={accessibleLabel}>
        {value.toLocaleString()} pt
        <svg aria-hidden="true" viewBox={`0 0 ${display.length * 15} 20`}>
          {Array.from(display, (digit, i) => (
            <g key={i} transform={`translate(${i * 15} 0)`}>
              {Object.entries(segments).map(([key, path]) => (
                <path key={key} d={path} opacity={digits[digit]?.includes(key) ? 1 : 0.14} />
              ))}
            </g>
          ))}
        </svg>
      </strong>
    </div>
  )
}
